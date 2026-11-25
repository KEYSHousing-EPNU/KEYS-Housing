import logging
import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt  # type: ignore
from jose import jwt, JWTError  # type: ignore
from fastapi import HTTPException, Depends  # type: ignore
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials  # type: ignore

from app.database import get_connection

logger = logging.getLogger("keys.security")

# bcrypt only looks at the first 72 BYTES of a password.
MAX_PASSWORD_BYTES = 72

# JWT configuration
SECRET_KEY = os.getenv("KEYS_JWT_SECRET")

if not SECRET_KEY:
    # Do not crash the whole API on a fresh machine. Use a random one-time key
    # instead: logins keep working, but every restart signs everyone out.
    # Set KEYS_JWT_SECRET in backend/.env for stable sessions.
    SECRET_KEY = secrets.token_urlsafe(48)
    logger.warning(
        "KEYS_JWT_SECRET is not set - using a temporary secret. "
        "Users will be logged out whenever the server restarts."
    )

ALGORITHM = "HS256"
VALID_ROLES = ("Student", "Owner", "Admin")
ACCESS_TOKEN_EXPIRE_MINUTES = 60


def password_too_long(password: str) -> bool:
    return len(password.encode("utf-8")) > MAX_PASSWORD_BYTES


def hash_password(password: str) -> str:
    return bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    ).decode("utf-8")


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    try:
        plain = plain_password.encode("utf-8")

        if len(plain) > MAX_PASSWORD_BYTES:
            return False

        return bcrypt.checkpw(plain, hashed_password.encode("utf-8"))
    except (ValueError, TypeError, AttributeError):
        # Malformed or missing hash in the database
        return False


def create_access_token(data: dict) -> str:
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def decode_access_token(token: str):
    try:
        return jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
    except JWTError:
        return None


# JWT Authentication
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"}
        )

    payload = decode_access_token(credentials.credentials)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user_id = payload.get("sub")
    role = payload.get("role")

    if not user_id or role not in VALID_ROLES:
        raise HTTPException(
            status_code=401,
            detail="Invalid token data",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        user_id = int(user_id)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid token data",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # A valid token is not enough: the account must still exist and be active
    # (so an admin disabling someone takes effect at once, not after the token
    # expires) and the role is the one stored in the database.
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT Role, IsActive FROM Users WHERE UserID = ?", (user_id,)
        )
        row = cursor.fetchone()
    except Exception as error:
        logger.error("Could not check the account: %s", error, exc_info=error)
        raise HTTPException(
            status_code=503,
            detail="The service is temporarily unavailable. Please try again."
        )
    finally:
        if conn is not None:
            conn.close()

    db_role = str(row.Role).strip() if row else None

    if not row or not row.IsActive or db_role not in VALID_ROLES:
        raise HTTPException(
            status_code=401,
            detail="Account not found or inactive",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return {
        "user_id": user_id,
        "role": db_role
    }


def require_role(*allowed_roles: str):
    """Dependency factory: only let the given roles in (403 otherwise).

    Usage:  current_user: dict = Depends(require_role("Admin"))
    """

    def checker(current_user: dict = Depends(get_current_user)):
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to do this"
            )
        return current_user

    return checker

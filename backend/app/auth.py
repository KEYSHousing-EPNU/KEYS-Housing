import logging

import pyodbc  # type: ignore
from fastapi import APIRouter, Depends, HTTPException  # type: ignore
from pydantic import BaseModel, EmailStr, Field, field_validator  # type: ignore

from app.database import get_connection
from app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    password_too_long,
    verify_password,
)

logger = logging.getLogger("keys.auth")

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=3, max_length=200)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    role: str = "Student"
    phone: str | None = Field(default=None, max_length=30)

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, value: str) -> str:
        # bcrypt limit is 72 bytes, and Arabic letters take 2 bytes each.
        if password_too_long(value):
            raise ValueError(
                "Password is too long (maximum 72 bytes; "
                "Arabic letters count as 2)"
            )
        return value

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=200)


def _user_payload(user) -> dict:
    return {
        "user_id": user.UserID,
        "full_name": user.FullName,
        "email": user.Email,
        "role": user.Role,
    }


@router.post("/register")
def register(data: RegisterRequest):
    if data.role not in ["Student", "Owner"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be Student or Owner"
        )

    email = str(data.email).strip().lower()
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute(
            "SELECT UserID FROM Users WHERE Email = ?",
            (email,)
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=409,
                detail="Email is already registered"
            )

        password_hash = hash_password(data.password)

        cursor.execute("""
            INSERT INTO Users
                (FullName, Email, Phone, PasswordHash, Role, IsActive)
            OUTPUT
                INSERTED.UserID,
                INSERTED.FullName,
                INSERTED.Email,
                INSERTED.Role
            VALUES (?, ?, ?, ?, ?, 1)
        """, (
            data.full_name.strip(),
            email,
            data.phone,
            password_hash,
            data.role
        ))

        user = cursor.fetchone()
        conn.commit()

        token = create_access_token({
            "sub": str(user.UserID),
            "role": user.Role
        })

        return {
            "message": "Account created successfully",
            "access_token": token,
            "token_type": "bearer",
            "user": _user_payload(user)
        }

    except HTTPException:
        if conn:
            conn.rollback()
        raise

    except pyodbc.IntegrityError as error:
        if conn:
            conn.rollback()

        logger.exception("Registration rejected by the database")

        text = str(error)

        # A UNIQUE column that allows NULL accepts only ONE empty value, so the
        # second account without a phone number is rejected as "duplicate (NULL)".
        # See database/fix_users_unique_nulls.sql for the permanent fix.
        if "(<NULL>)" in text:
            raise HTTPException(
                status_code=400,
                detail="Please enter your phone number to create the account."
            )

        # 2627 / 2601 = duplicate value in a UNIQUE column
        if "2627" in text or "2601" in text:
            raise HTTPException(
                status_code=409,
                detail="This email or phone number is already registered"
            )

        raise HTTPException(
            status_code=400,
            detail="The database rejected this data. Check the server log."
        )

    except Exception:
        logger.exception("Registration failed")
        if conn:
            conn.rollback()
        raise HTTPException(
            status_code=500,
            detail="Registration failed"
        )

    finally:
        if conn:
            conn.close()


@router.post("/login")
def login(data: LoginRequest):
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                UserID,
                FullName,
                Email,
                PasswordHash,
                Role,
                IsActive
            FROM Users
            WHERE Email = ?
        """, (str(data.email).strip().lower(),))

        user = cursor.fetchone()

        if not user or not verify_password(
            data.password,
            user.PasswordHash
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password"
            )

        if not user.IsActive:
            raise HTTPException(
                status_code=403,
                detail="Account is inactive"
            )

        token = create_access_token({
            "sub": str(user.UserID),
            "role": user.Role
        })

        return {
            "message": "Login successful",
            "access_token": token,
            "token_type": "bearer",
            "user": _user_payload(user)
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Login failed")
        raise HTTPException(
            status_code=500,
            detail="Login failed"
        )

    finally:
        if conn:
            conn.close()


@router.get("/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    """Return the logged-in user's profile (also used to validate a saved token)."""
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT UserID, FullName, Email, Role, IsActive
            FROM Users
            WHERE UserID = ?
        """, (current_user["user_id"],))

        user = cursor.fetchone()

        if not user or not user.IsActive:
            raise HTTPException(
                status_code=401,
                detail="Account not found or inactive",
                headers={"WWW-Authenticate": "Bearer"}
            )

        return {
            "message": "Authenticated successfully",
            "user": _user_payload(user)
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Could not load profile")
        raise HTTPException(
            status_code=500,
            detail="Could not load profile"
        )

    finally:
        if conn:
            conn.close()
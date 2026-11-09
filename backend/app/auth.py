
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, EmailStr
from app.database import get_connection
from app.security import (
    hash_password,
    verify_password,
    create_access_token
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=3, max_length=200)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    role: str = "Student"
    phone: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


@router.post("/register")
def register(data: RegisterRequest):
    if data.role not in ["Student", "Owner"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be Student or Owner"
        )

    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute(
            "SELECT UserID FROM Users WHERE Email = ?",
            (str(data.email),)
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
            str(data.email).lower(),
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
            "user": {
                "user_id": user.UserID,
                "full_name": user.FullName,
                "email": user.Email,
                "role": user.Role
            }
        }

    except HTTPException:
        if conn:
            conn.rollback()
        raise

    except Exception:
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
        """, (str(data.email).lower(),))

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
            "user": {
                "user_id": user.UserID,
                "full_name": user.FullName,
                "email": user.Email,
                "role": user.Role
            }
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Login failed"
        )

    finally:
        if conn:
            conn.close()

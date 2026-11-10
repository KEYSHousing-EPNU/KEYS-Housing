"""Role-based endpoints.

    Public   GET  /api/locations                      (needed by the owner's "add property" form)
    Owner    POST /api/owner/properties               add a listing (starts as "Pending")
    Student  GET  /api/student/requests               the student's own contact requests
    Admin    GET  /api/admin/overview                 totals
             GET  /api/admin/properties[?status=]     every property, any status
             POST /api/admin/properties/{id}/status   Approved | Rejected | Pending
             GET  /api/admin/users                    every account
             POST /api/admin/users/{id}/active        enable / disable an account
             GET  /api/admin/contact-requests         latest contact requests

Every Owner / Student / Admin endpoint checks the role from the signed login
token on the server, so hiding a button in the website is never the only guard.
"""
import logging
from contextlib import contextmanager
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query  # type: ignore
from pydantic import BaseModel, Field  # type: ignore

from app.database import get_connection
from app.security import require_role

logger = logging.getLogger("keys.portal")

router = APIRouter()

PROPERTY_STATUSES = ("Pending", "Approved", "Rejected")


def _iso(value):
    return value.isoformat() if value is not None else None


@contextmanager
def _db():
    """Open a connection and always close it. Any unexpected error becomes a
    generic 500 (the real error goes to the server log)."""
    conn = None
    try:
        conn = get_connection()
        yield conn
    except HTTPException:
        if conn is not None:
            conn.rollback()
        raise
    except Exception as error:
        logger.error("Database error: %s", error, exc_info=error)
        if conn is not None:
            try:
                conn.rollback()
            except Exception:
                pass
        raise HTTPException(status_code=500, detail="The server had a problem")
    finally:
        if conn is not None:
            conn.close()


# ---------------------------------------------------------------------------
# Public: locations
# ---------------------------------------------------------------------------
@router.get("/api/locations")
def list_db_locations():
    with _db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT LocationID, Governorate, City, District, Address
            FROM Locations
            ORDER BY Governorate, City, District
        """)
        return [
            {
                "location_id": r.LocationID,
                "governorate": r.Governorate,
                "city": r.City,
                "district": r.District,
                "address": r.Address,
            }
            for r in cursor.fetchall()
        ]


# ---------------------------------------------------------------------------
# Owner: add a property
# ---------------------------------------------------------------------------
class PropertyCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    property_type: Literal["Apartment", "Room"]
    monthly_rent: float = Field(..., gt=0, le=1_000_000)
    bedrooms: int = Field(..., ge=0, le=20)
    bathrooms: int = Field(..., ge=0, le=20)
    capacity: int = Field(..., ge=1, le=50)
    is_furnished: bool = False
    location_id: int


@router.post("/api/owner/properties", status_code=201)
def create_property(
    data: PropertyCreate,
    current_user: dict = Depends(require_role("Owner")),
):
    """A new listing is saved as "Pending" and only shows publicly after an
    admin approves it."""
    with _db() as conn:
        cursor = conn.cursor()

        cursor.execute(
            "SELECT 1 FROM Locations WHERE LocationID = ?", (data.location_id,)
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=400, detail="Unknown location")

        cursor.execute("""
            INSERT INTO Properties
                (OwnerID, LocationID, Title, Description, PropertyType,
                 MonthlyRent, Bedrooms, Bathrooms, Capacity, IsFurnished,
                 Status, CreatedAt, UpdatedAt)
            OUTPUT INSERTED.PropertyID, INSERTED.Status
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending',
                    SYSDATETIME(), SYSDATETIME())
        """, (
            current_user["user_id"],
            data.location_id,
            data.title.strip(),
            (data.description or "").strip() or None,
            data.property_type,
            data.monthly_rent,
            data.bedrooms,
            data.bathrooms,
            data.capacity,
            1 if data.is_furnished else 0,
        ))
        row = cursor.fetchone()
        conn.commit()

        return {
            "message": "Property submitted. It will be visible after an admin approves it.",
            "property_id": row.PropertyID,
            "status": row.Status,
        }


# ---------------------------------------------------------------------------
# Student: my requests
# ---------------------------------------------------------------------------
@router.get("/api/student/requests")
def my_requests(current_user: dict = Depends(require_role("Student"))):
    with _db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT
                cr.RequestID,
                cr.PropertyID,
                p.Title,
                u.FullName AS OwnerName,
                u.Email AS OwnerEmail,
                cr.Message,
                cr.Status,
                cr.CreatedAt
            FROM ContactRequests cr
            INNER JOIN Properties p ON cr.PropertyID = p.PropertyID
            INNER JOIN Users u ON p.OwnerID = u.UserID
            WHERE cr.StudentID = ?
            ORDER BY cr.CreatedAt DESC
        """, (current_user["user_id"],))

        return [
            {
                "request_id": r.RequestID,
                "property_id": r.PropertyID,
                "property_title": r.Title,
                "owner_name": r.OwnerName,
                "owner_email": r.OwnerEmail,
                "message": r.Message,
                "status": r.Status,
                "created_at": _iso(r.CreatedAt),
            }
            for r in cursor.fetchall()
        ]


# ---------------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------------
admin_only = require_role("Admin")


@router.get("/api/admin/overview")
def admin_overview(_: dict = Depends(admin_only)):
    with _db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT Role, COUNT(*) AS N FROM Users GROUP BY Role")
        users = {r.Role: r.N for r in cursor.fetchall()}

        cursor.execute("SELECT Status, COUNT(*) AS N FROM Properties GROUP BY Status")
        properties = {r.Status: r.N for r in cursor.fetchall()}

        cursor.execute("SELECT COUNT(*) AS N FROM ContactRequests")
        requests = cursor.fetchone().N

        return {
            "users": {
                "students": users.get("Student", 0),
                "owners": users.get("Owner", 0),
                "admins": users.get("Admin", 0),
                "total": sum(users.values()),
            },
            "properties": {
                "pending": properties.get("Pending", 0),
                "approved": properties.get("Approved", 0),
                "rejected": properties.get("Rejected", 0),
                "total": sum(properties.values()),
            },
            "contact_requests": requests,
        }


@router.get("/api/admin/properties")
def admin_properties(
    status: Optional[str] = Query(default=None),
    _: dict = Depends(admin_only),
):
    if status is not None and status not in PROPERTY_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="status must be Pending, Approved or Rejected",
        )

    with _db() as conn:
        cursor = conn.cursor()

        sql = """
            SELECT
                p.PropertyID, p.Title, p.PropertyType, p.MonthlyRent,
                p.Bedrooms, p.Status, p.CreatedAt,
                l.City, l.District,
                u.FullName AS OwnerName, u.Email AS OwnerEmail
            FROM Properties p
            INNER JOIN Locations l ON p.LocationID = l.LocationID
            INNER JOIN Users u ON p.OwnerID = u.UserID
        """
        params: list = []
        if status:
            sql += " WHERE p.Status = ?"
            params.append(status)
        sql += " ORDER BY CASE WHEN p.Status = 'Pending' THEN 0 ELSE 1 END, p.CreatedAt DESC"

        cursor.execute(sql, params)
        return [
            {
                "property_id": r.PropertyID,
                "title": r.Title,
                "property_type": r.PropertyType,
                "monthly_rent": float(r.MonthlyRent),
                "bedrooms": r.Bedrooms,
                "status": r.Status,
                "created_at": _iso(r.CreatedAt),
                "area": r.District or r.City,
                "owner_name": r.OwnerName,
                "owner_email": r.OwnerEmail,
            }
            for r in cursor.fetchall()
        ]


class StatusChange(BaseModel):
    status: Literal["Pending", "Approved", "Rejected"]


@router.post("/api/admin/properties/{property_id}/status")
def admin_set_property_status(
    property_id: int,
    data: StatusChange,
    _: dict = Depends(admin_only),
):
    with _db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE Properties
            SET Status = ?, UpdatedAt = SYSDATETIME()
            WHERE PropertyID = ?
        """, (data.status, property_id))

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Property not found")

        conn.commit()
        return {"property_id": property_id, "status": data.status}


@router.get("/api/admin/users")
def admin_users(_: dict = Depends(admin_only)):
    with _db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT UserID, FullName, Email, Phone, Role, IsActive
            FROM Users
            ORDER BY Role, FullName
        """)
        return [
            {
                "user_id": r.UserID,
                "full_name": r.FullName,
                "email": r.Email,
                "phone": r.Phone,
                "role": r.Role,
                "is_active": bool(r.IsActive),
            }
            for r in cursor.fetchall()
        ]


class ActiveChange(BaseModel):
    is_active: bool


@router.post("/api/admin/users/{user_id}/active")
def admin_set_user_active(
    user_id: int,
    data: ActiveChange,
    current_user: dict = Depends(admin_only),
):
    if user_id == current_user["user_id"] and not data.is_active:
        raise HTTPException(
            status_code=400, detail="You cannot disable your own account"
        )

    with _db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE Users SET IsActive = ? WHERE UserID = ?",
            (1 if data.is_active else 0, user_id),
        )

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="User not found")

        conn.commit()
        return {"user_id": user_id, "is_active": data.is_active}


@router.get("/api/admin/contact-requests")
def admin_contact_requests(_: dict = Depends(admin_only)):
    with _db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT TOP 100
                cr.RequestID, p.Title,
                s.FullName AS StudentName, o.FullName AS OwnerName,
                cr.Message, cr.Status, cr.CreatedAt
            FROM ContactRequests cr
            INNER JOIN Properties p ON cr.PropertyID = p.PropertyID
            INNER JOIN Users s ON cr.StudentID = s.UserID
            INNER JOIN Users o ON p.OwnerID = o.UserID
            ORDER BY cr.CreatedAt DESC
        """)
        return [
            {
                "request_id": r.RequestID,
                "property_title": r.Title,
                "student_name": r.StudentName,
                "owner_name": r.OwnerName,
                "message": r.Message,
                "status": r.Status,
                "created_at": _iso(r.CreatedAt),
            }
            for r in cursor.fetchall()
        ]

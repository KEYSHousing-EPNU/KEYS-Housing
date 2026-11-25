import logging
import os
import re
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query  # type: ignore
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from fastapi.staticfiles import StaticFiles  # type: ignore
from pydantic import BaseModel, Field  # type: ignore

from app.algorithms.binary_search import binary_search
from app.algorithms.recommendation import calculate_compatibility
from app.algorithms.search import linear_search
from app.algorithms.sorting import bubble_sort, merge_sort
from app.auth import router as auth_router
from app.portal import router as portal_router
from app.uploads import UPLOAD_ROOT, ensure_upload_dirs, router as uploads_router
from app.algorithms import get_sample_graph
from app.database import get_connection
from app.routing import commute_summary, find_route, list_locations
from app.security import get_current_user

logger = logging.getLogger("keys.api")


def _server_error(message: str, error: Exception) -> HTTPException:
    """Log the real error on the server; send the client a generic message."""
    logger.error("%s: %s", message, error, exc_info=error)
    return HTTPException(status_code=500, detail=message)


def _iso(value):
    return value.isoformat() if value is not None else None


def _allowed_origins() -> list[str]:
    raw = os.getenv(
        "KEYS_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(
    title="KEYS Housing API",
    description="Student Housing Platform API",
    version="1.0.0"
)

# Login uses a Bearer token (no cookies), so credentials are not needed and
# a wildcard origin is not combined with them.
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(portal_router)
app.include_router(uploads_router)

# Uploaded property photos are served as plain files.
ensure_upload_dirs()
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_ROOT)), name="uploads")


class ContactRequestCreate(BaseModel):
    property_id: int
    message: str = Field(..., min_length=5, max_length=1000)


class AIRecommendationRequest(BaseModel):
    min_budget: float = Field(..., ge=0)
    max_budget: float = Field(..., ge=0)
    locations: list[str] = Field(default_factory=list)
    property_type: str
    min_bedrooms: int = Field(..., ge=0)
    furnishing: str


class AIChatPreferences(BaseModel):
    min_budget: float = Field(default=0, ge=0)
    max_budget: float = Field(default=100000, ge=0)
    locations: list[str] = Field(default_factory=list)
    property_type: str = "Apartment"
    min_bedrooms: int = Field(default=0, ge=0)
    furnishing: str = "Any"


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=1000)
    preferences: Optional[AIChatPreferences] = None


@app.get("/")
def home():
    return {
        "message": "Welcome to KEYS Housing API",
        "status": "Running"
    }


@app.get("/api/health")
def health_check():
    try:
        conn = get_connection()
        conn.close()
        return {
            "status": "OK",
            "database": "Connected",
            "project": "KEYS Housing"
        }
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )


@app.get("/api/properties")
def get_properties():
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        # 1. Get properties and their locations
        cursor.execute("""
            SELECT
                p.PropertyID,
                p.OwnerID,
                p.LocationID,
                p.Title,
                p.Description,
                p.PropertyType,
                p.MonthlyRent,
                p.Bedrooms,
                p.Bathrooms,
                p.Capacity,
                p.IsFurnished,
                p.Status,
                p.CreatedAt,
                p.UpdatedAt,
                l.Governorate,
                l.City,
                l.District,
                l.Address,
                l.Latitude,
                l.Longitude
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = 'Approved'
            ORDER BY p.CreatedAt DESC
        """)

        rows = cursor.fetchall()
        properties = {}

        for row in rows:
            properties[row.PropertyID] = {
                "property_id": row.PropertyID,
                "owner_id": row.OwnerID,
                "location_id": row.LocationID,
                "title": row.Title,
                "description": row.Description,
                "property_type": row.PropertyType,
                "monthly_rent": float(row.MonthlyRent),
                "bedrooms": row.Bedrooms,
                "bathrooms": row.Bathrooms,
                "capacity": row.Capacity,
                "is_furnished": bool(row.IsFurnished),
                "status": row.Status,
                "created_at": _iso(row.CreatedAt),
                "updated_at": _iso(row.UpdatedAt),
                "location": {
                    "governorate": row.Governorate,
                    "city": row.City,
                    "district": row.District,
                    "address": row.Address,
                    "latitude": (
                        float(row.Latitude)
                        if row.Latitude is not None else None
                    ),
                    "longitude": (
                        float(row.Longitude)
                        if row.Longitude is not None else None
                    )
                },
                "images": [],
                "amenities": []
            }

        if not properties:
            return []

        # 2. Get property images
        property_ids = list(properties.keys())
        placeholders = ",".join("?" for _ in property_ids)

        cursor.execute(f"""
            SELECT PropertyID, ImageURL, IsPrimary
            FROM PropertyImages
            WHERE PropertyID IN ({placeholders})
            ORDER BY IsPrimary DESC, UploadedAt DESC
        """, property_ids)

        for row in cursor.fetchall():
            properties[row.PropertyID]["images"].append({
                "image_url": row.ImageURL,
                "is_primary": bool(row.IsPrimary)
            })

        # 3. Get property amenities
        cursor.execute(f"""
            SELECT pa.PropertyID, a.AmenityID, a.AmenityName
            FROM PropertyAmenities pa
            INNER JOIN Amenities a
                ON pa.AmenityID = a.AmenityID
            WHERE pa.PropertyID IN ({placeholders})
            ORDER BY a.AmenityName
        """, property_ids)

        for row in cursor.fetchall():
            properties[row.PropertyID]["amenities"].append({
                "amenity_id": row.AmenityID,
                "amenity_name": row.AmenityName
            })

        return list(properties.values())

    except Exception as error:
        raise _server_error("Could not retrieve properties", error)

    finally:
        if conn is not None:
            conn.close()


@app.get("/api/properties/search")
def search_properties(
    q: Optional[str] = None,
    city: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_capacity: Optional[int] = None,
    sort_by: str = "price_asc"
):
    allowed_sorts = {
        "price_asc": "p.MonthlyRent ASC",
        "price_desc": "p.MonthlyRent DESC",
        "rating_desc": """
            CASE WHEN r.AverageRating IS NULL THEN 1 ELSE 0 END,
            r.AverageRating DESC
        """
    }

    if sort_by not in allowed_sorts:
        raise HTTPException(
            status_code=400,
            detail="Invalid sort_by. Use price_asc, price_desc, or rating_desc"
        )

    if min_price is not None and min_price < 0:
        raise HTTPException(status_code=400, detail="min_price cannot be negative")

    if max_price is not None and max_price < 0:
        raise HTTPException(status_code=400, detail="max_price cannot be negative")

    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=400, detail="min_price cannot exceed max_price")

    if min_capacity is not None and min_capacity < 1:
        raise HTTPException(status_code=400, detail="min_capacity must be at least 1")

    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        sql = """
            SELECT
                p.PropertyID,
                p.Title,
                p.Description,
                p.PropertyType,
                p.MonthlyRent,
                p.Bedrooms,
                p.Bathrooms,
                p.Capacity,
                p.IsFurnished,
                l.Governorate,
                l.City,
                l.District,
                l.Address,
                l.Latitude,
                l.Longitude,
                r.AverageRating,
                COALESCE(r.ReviewCount, 0) AS ReviewCount

            FROM Properties p

            INNER JOIN Locations l
                ON p.LocationID = l.LocationID

            LEFT JOIN (
                SELECT
                    PropertyID,
                    AVG(CAST(Rating AS DECIMAL(10,2))) AS AverageRating,
                    COUNT(*) AS ReviewCount
                FROM Reviews
                GROUP BY PropertyID
            ) r ON p.PropertyID = r.PropertyID

            WHERE p.Status = ?
        """

        params = ["Approved"]

        if q:
            sql += " AND (p.Title LIKE ? OR p.Description LIKE ?)"
            params.extend([f"%{q}%", f"%{q}%"])

        if city:
            sql += " AND l.City LIKE ?"
            params.append(f"%{city}%")

        if min_price is not None:
            sql += " AND p.MonthlyRent >= ?"
            params.append(min_price)

        if max_price is not None:
            sql += " AND p.MonthlyRent <= ?"
            params.append(max_price)

        if min_capacity is not None:
            sql += " AND p.Capacity >= ?"
            params.append(min_capacity)

        sql += " ORDER BY " + allowed_sorts[sort_by]

        cursor.execute(sql, params)

        results = []

        for row in cursor.fetchall():
            results.append({
                "property_id": row.PropertyID,
                "title": row.Title,
                "description": row.Description,
                "property_type": row.PropertyType,
                "monthly_rent": float(row.MonthlyRent),
                "bedrooms": row.Bedrooms,
                "bathrooms": row.Bathrooms,
                "capacity": row.Capacity,
                "is_furnished": bool(row.IsFurnished),
                "location": {
                    "governorate": row.Governorate,
                    "city": row.City,
                    "district": row.District,
                    "address": row.Address,
                    "latitude": float(row.Latitude) if row.Latitude is not None else None,
                    "longitude": float(row.Longitude) if row.Longitude is not None else None
                },
                "average_rating": float(row.AverageRating) if row.AverageRating is not None else None,
                "review_count": row.ReviewCount
            })

        return {
            "total": len(results),
            "filters": {
                "q": q,
                "city": city,
                "min_price": min_price,
                "max_price": max_price,
                "min_capacity": min_capacity,
                "sort_by": sort_by
            },
            "properties": results
        }

    except Exception as error:
        raise _server_error("Search failed", error)

    finally:
        if conn is not None:
            conn.close()


@app.get("/api/properties/linear-search")
def linear_search_properties(keyword: str):
    if not keyword.strip():
        raise HTTPException(
            status_code=400,
            detail="Search keyword cannot be empty"
        )

    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.MonthlyRent,
                p.PropertyType,
                l.City
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = ?
        """, ("Approved",))

        properties = []

        for row in cursor.fetchall():
            properties.append({
                "property_id": row.PropertyID,
                "title": row.Title,
                "monthly_rent": float(row.MonthlyRent),
                "property_type": row.PropertyType,
                "location": {
                    "city": row.City
                }
            })

        results = linear_search(properties, keyword)

        return {
            "algorithm": "Linear Search",
            "keyword": keyword,
            "total_results": len(results),
            "properties": results
        }

    except Exception as error:
        raise _server_error("Linear search failed", error)

    finally:
        if conn is not None:
            conn.close()
@app.get("/api/properties/binary-search")
def binary_search_properties(property_id: int):
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.MonthlyRent,
                p.PropertyType,
                l.City
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = ?
            ORDER BY p.PropertyID ASC
        """, ("Approved",))

        properties = []

        for row in cursor.fetchall():
            properties.append({
                "property_id": row.PropertyID,
                "title": row.Title,
                "monthly_rent": float(row.MonthlyRent),
                "property_type": row.PropertyType,
                "location": {
                    "city": row.City
                }
            })

        result = binary_search(properties, property_id)

        return {
            "algorithm": "Binary Search",
            "property_id": property_id,
            "found": result is not None,
            "property": result
        }

    except Exception as error:
        raise _server_error("Binary search failed", error)

    finally:
        if conn is not None:
            conn.close()

@app.get("/api/properties/bubble-sort")
def bubble_sort_properties():
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.MonthlyRent,
                p.PropertyType,
                l.City
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = ?
        """, ("Approved",))

        properties = []

        for row in cursor.fetchall():
            properties.append({
                "property_id": row.PropertyID,
                "title": row.Title,
                "monthly_rent": float(row.MonthlyRent),
                "property_type": row.PropertyType,
                "location": {
                    "city": row.City
                }
            })

        sorted_properties = bubble_sort(properties)

        return {
            "algorithm": "Bubble Sort",
            "sort_by": "monthly_rent",
            "order": "ascending",
            "total_results": len(sorted_properties),
            "properties": sorted_properties
        }

    except Exception as error:
        raise _server_error("Bubble sort failed", error)

    finally:
        if conn is not None:
            conn.close()
@app.get("/api/properties/merge-sort")
def merge_sort_properties():
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.MonthlyRent,
                p.PropertyType,
                l.City
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = ?
        """, ("Approved",))

        properties = []

        for row in cursor.fetchall():
            properties.append({
                "property_id": row.PropertyID,
                "title": row.Title,
                "monthly_rent": float(row.MonthlyRent),
                "property_type": row.PropertyType,
                "location": {
                    "city": row.City
                }
            })

        sorted_properties = merge_sort(properties)

        return {
            "algorithm": "Merge Sort",
            "sort_by": "monthly_rent",
            "order": "ascending",
            "total_results": len(sorted_properties),
            "properties": sorted_properties
        }

    except Exception as error:
        raise _server_error("Merge sort failed", error)

    finally:
        if conn is not None:
            conn.close()
@app.post("/api/contact-requests")
def create_contact_request(
    data: ContactRequestCreate,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "Student":
        raise HTTPException(
            status_code=403,
            detail="Only student accounts can contact property owners"
        )

    student_id = current_user["user_id"]
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        # 1. Validate student
        cursor.execute("""
            SELECT UserID, FullName
            FROM Users
            WHERE UserID = ?
              AND Role = 'Student'
              AND IsActive = 1
        """, (student_id,))

        student = cursor.fetchone()

        if not student:
            raise HTTPException(
                status_code=404,
                detail="Active student account not found"
            )

        # 2. Validate property and get owner
        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.OwnerID,
                u.FullName AS OwnerName,
                u.Email AS OwnerEmail
            FROM Properties p
            INNER JOIN Users u
                ON p.OwnerID = u.UserID
            WHERE p.PropertyID = ?
              AND p.Status = 'Approved'
              AND u.Role = 'Owner'
              AND u.IsActive = 1
        """, (data.property_id,))

        property_data = cursor.fetchone()

        if not property_data:
            raise HTTPException(
                status_code=404,
                detail="Approved property or active owner not found"
            )

        # 3. Save contact request
        cursor.execute("""
            INSERT INTO ContactRequests
                (StudentID, PropertyID, Message)
            OUTPUT INSERTED.RequestID, INSERTED.Status, INSERTED.CreatedAt
            VALUES (?, ?, ?)
        """, (
            student_id,
            data.property_id,
            data.message.strip()
        ))

        saved_request = cursor.fetchone()
        conn.commit()

        return {
            "message": "Contact request submitted successfully",
            "request": {
                "request_id": saved_request.RequestID,
                "student_id": student_id,
                "student_name": student.FullName,
                "property_id": property_data.PropertyID,
                "property_title": property_data.Title,
                "owner_id": property_data.OwnerID,
                "owner_name": property_data.OwnerName,
                "owner_email": property_data.OwnerEmail,
                "message": data.message.strip(),
                "status": saved_request.Status,
                "created_at": _iso(saved_request.CreatedAt)
            }
        }

    except HTTPException:
        if conn is not None:
            conn.rollback()
        raise

    except Exception as error:
        if conn is not None:
            conn.rollback()

        raise _server_error("Could not submit contact request", error)

    finally:
        if conn is not None:
            conn.close()
@app.get("/api/students/{student_id}/recommendations")
def get_student_recommendations(
    student_id: int,
    current_user: dict = Depends(get_current_user)
):
    if (
        current_user["role"] != "Student"
        or current_user["user_id"] != student_id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only view your own recommendations"
        )

    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        # 1. Get student preferences
        cursor.execute("""
            SELECT
                sp.StudentID,
                sp.MinBudget,
                sp.MaxBudget,
                sp.PreferredLocationID,
                sp.PreferredPropertyType,
                sp.MinBedrooms,
                sp.WantsFurnished,
                pl.City AS PreferredCity,
                pl.District AS PreferredDistrict
            FROM StudentPreferences sp
            LEFT JOIN Locations pl
                ON sp.PreferredLocationID = pl.LocationID
            WHERE sp.StudentID = ?
        """, (student_id,))

        row = cursor.fetchone()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="Student preferences not found"
            )

        preferences = {
            "min_budget": (
                float(row.MinBudget)
                if row.MinBudget is not None else None
            ),
            "max_budget": (
                float(row.MaxBudget)
                if row.MaxBudget is not None else None
            ),
            "preferred_location_id": row.PreferredLocationID,
            "preferred_property_type": row.PreferredPropertyType,
            "min_bedrooms": row.MinBedrooms,
            "wants_furnished": (
                bool(row.WantsFurnished)
                if row.WantsFurnished is not None else None
            ),
            "preferred_city": row.PreferredCity,
            "preferred_district": row.PreferredDistrict
        }

        # 2. Get approved properties
        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.Description,
                p.PropertyType,
                p.MonthlyRent,
                p.Bedrooms,
                p.Bathrooms,
                p.Capacity,
                p.IsFurnished,
                p.LocationID,
                l.City,
                l.District,
                l.Address,
                l.Latitude,
                l.Longitude
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = 'Approved'
        """)

        recommendations = []

        # 3. Calculate compatibility
        for row in cursor.fetchall():

            property_data = {
                "property_id": row.PropertyID,
                "title": row.Title,
                "description": row.Description,
                "property_type": row.PropertyType,
                "monthly_rent": float(row.MonthlyRent),
                "bedrooms": row.Bedrooms,
                "bathrooms": row.Bathrooms,
                "capacity": row.Capacity,
                "is_furnished": (
                    bool(row.IsFurnished)
                    if row.IsFurnished is not None else None
                ),
                "location_id": row.LocationID,
                "city": row.City,
                "district": row.District,
                "location": {
                    "city": row.City,
                    "district": row.District,
                    "address": row.Address,
                    "latitude": (
                        float(row.Latitude)
                        if row.Latitude is not None else None
                    ),
                    "longitude": (
                        float(row.Longitude)
                        if row.Longitude is not None else None
                    )
                }
            }

            result = calculate_compatibility(
                property_data,
                preferences
            )

            recommendations.append({
                **property_data,
                **result
            })

        # 4. Sort by compatibility score
        recommendations.sort(
            key=lambda item: item["compatibility_score"],
            reverse=True
        )

        return {
            "student_id": student_id,
            "algorithm": "Weighted Compatibility Scoring",
            "weights": {
                "budget": 35,
                "property_type": 25,
                "bedrooms": 15,
                "furnished": 15,
                "location": 10
            },
            "total_properties": len(recommendations),
            "recommendations": recommendations
        }

    except HTTPException:
        raise

    except Exception as error:
        raise _server_error("Recommendation failed", error)

    finally:
        if conn is not None:
            conn.close()

@app.post("/api/ai/recommendations")
def get_ai_recommendations(data: AIRecommendationRequest):
    conn = None

    try:
        # 1. Validate form data
        if data.min_budget > data.max_budget:
            raise HTTPException(
                status_code=400,
                detail="Minimum budget cannot exceed maximum budget"
            )

        if data.property_type not in ["Apartment", "Room"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid property type"
            )

        if data.furnishing not in [
            "Furnished", "Unfurnished", "Any"
        ]:
            raise HTTPException(
                status_code=400,
                detail="Invalid furnishing preference"
            )

        allowed_locations = {
            "حي الشرق",
            "حي العرب",
            "رمانة",
            "القنطرة",
            "بالوظة",
            "الشهداء"
        }

        invalid_locations = [
            location for location in data.locations
            if location not in allowed_locations
        ]

        if invalid_locations:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid locations: {invalid_locations}"
            )

        conn = get_connection()
        cursor = conn.cursor()

        # 2. Get selected location IDs
        location_aliases = {
            "حي الشرق": {
                "city": {"بورسعيد"},
                "district": {"حي الشرق"}
            },
            "حي العرب": {
                "city": {"بورسعيد"},
                "district": {"حي العرب"}
            },
            "رمانة": {
                "city": {"رمانة"},
                "district": {"مركز رمانة"}
            },
            "القنطرة": {
                "city": {"القنطرة", "القنطرة شرق"},
                "district": {"القنطرة", "القنطرة شرق"}
            },
            "بالوظة": {
                "city": {"بالوظة"},
                "district": {"بالوظة"}
            },
            "الشهداء": {
                "city": {"الشهداء"},
                "district": {"الشهداء"}
            }
        }

        selected_location_ids = set()

        if data.locations:
            cursor.execute("""
                SELECT LocationID, City, District
                FROM Locations
            """)

            for location in cursor.fetchall():
                city = (location.City or "").strip()
                district = (location.District or "").strip()

                for selected in data.locations:
                    aliases = location_aliases[selected]

                    if (
                        city in aliases["city"]
                        and district in aliases["district"]
                    ):
                        selected_location_ids.add(
                            location.LocationID
                        )

            if not selected_location_ids:
                raise HTTPException(
                    status_code=400,
                    detail="No matching locations found"
                )

        # 3. Get approved properties
        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.Description,
                p.PropertyType,
                p.MonthlyRent,
                p.Bedrooms,
                p.Bathrooms,
                p.Capacity,
                p.IsFurnished,
                p.LocationID,
                l.Governorate,
                l.City,
                l.District,
                l.Address,
                l.Latitude,
                l.Longitude
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.Status = 'Approved'
        """)

        recommendations = []

        # 4. Prepare student preferences
        wants_furnished = None

        if data.furnishing == "Furnished":
            wants_furnished = True
        elif data.furnishing == "Unfurnished":
            wants_furnished = False

        # 5. Calculate compatibility for each property
        for row in cursor.fetchall():

            property_data = {
                "property_id": row.PropertyID,
                "title": row.Title,
                "description": row.Description,
                "property_type": row.PropertyType,
                "monthly_rent": float(row.MonthlyRent),
                "bedrooms": row.Bedrooms,
                "bathrooms": row.Bathrooms,
                "capacity": row.Capacity,
                "is_furnished": (
                    bool(row.IsFurnished)
                    if row.IsFurnished is not None else None
                ),
                "location_id": row.LocationID,
                "city": row.City,
                "district": row.District,
                "location": {
                    "governorate": row.Governorate,
                    "city": row.City,
                    "district": row.District,
                    "address": row.Address,
                    "latitude": (
                        float(row.Latitude)
                        if row.Latitude is not None else None
                    ),
                    "longitude": (
                        float(row.Longitude)
                        if row.Longitude is not None else None
                    )
                }
            }

            preferences = {
                "min_budget": data.min_budget,
                "max_budget": data.max_budget,
                "preferred_property_type": data.property_type,
                "min_bedrooms": data.min_bedrooms,
                "wants_furnished": wants_furnished,

                # Support multiple selected locations
                "preferred_location_id": (
                    row.LocationID
                    if row.LocationID in selected_location_ids
                    else -1
                ) if data.locations else None,

                "preferred_city": None,
                "preferred_district": None
            }

            result = calculate_compatibility(
                property_data,
                preferences
            )

            recommendations.append({
                **property_data,
                **result
            })

        # 6. Sort by compatibility score (cheaper first when scores tie)
        recommendations.sort(
            key=lambda item: (
                -item["compatibility_score"],
                item["monthly_rent"]
            )
        )

        # 7. Attach the primary photo to every recommendation
        for item in recommendations:
            item["image_url"] = None

        if recommendations:
            by_id = {r["property_id"]: r for r in recommendations}
            marks = ",".join("?" for _ in by_id)
            cursor.execute(f"""
                SELECT PropertyID, ImageURL
                FROM PropertyImages
                WHERE PropertyID IN ({marks})
                ORDER BY IsPrimary ASC, UploadedAt ASC
            """, list(by_id))
            # Ordered so the primary photo is written last and wins.
            for img in cursor.fetchall():
                by_id[img.PropertyID]["image_url"] = img.ImageURL

        return {
            "algorithm": "Weighted Compatibility Scoring",
            "weights": {
                "budget": 35,
                "property_type": 25,
                "bedrooms": 15,
                "furnished": 15,
                "location": 10
            },
            "total_properties": len(recommendations),
            "recommendations": recommendations
        }

    except HTTPException:
        raise

    except Exception as error:
        raise _server_error("AI recommendation failed", error)

    finally:
        if conn is not None:
            conn.close()


@app.post("/api/ai/chat")
def ai_chat(data: AIChatRequest):
    """
    Phase-one conversational assistant.

    This is an intent-based assistant, not an external generative LLM.
    It uses the existing recommendation engine and returns real approved
    properties from the database when the user asks for suggestions.
    """
    message = data.message.strip()
    normalized = message.casefold()

    recommendation_terms = (
        "recommend", "recommendation", "find", "search", "apartment",
        "property", "properties", "housing", "رشح", "رشحلي", "رشح لي",
        "دور", "ابحث", "عايز", "عاوزه", "عاوز", "شقة", "سكن",
        "عقار", "عقارات", "مناسب"
    )
    route_terms = (
        "route", "transport", "transportation", "مواصلات",
        "اوصل", "أوصل", "ازاي اوصل", "كيف اصل", "طريق"
    )
    compare_terms = (
        "compare", "comparison", "فرق", "قارن", "مقارنة", "الاتنين"
    )
    cheapest_terms = (
        "cheap", "cheapest", "lowest", "أرخص", "ارخص", "الأقل تكلفة",
        "اقل تكلفة", "أوفر", "اوفر"
    )

    if any(term in normalized for term in route_terms):
        return {
            "intent": "route_help",
            "message": (
                "أقدر أساعدك في اختيار طريقة الوصول. افتح Route Planner "
                "أسفل صفحة AI وحدد نقطة البداية والجامعة، ثم اختر أقل تكلفة "
                "أو أقل وقت. النتائج تعتمد على بيانات شبكة الطرق المتاحة."
            ),
            "recommendations": []
        }

    if any(term in normalized for term in compare_terms):
        return {
            "intent": "compare_help",
            "message": (
                "للمقارنة الدقيقة، افتح العقارات التي تريد مقارنتها وأرسل "
                "أسماءها أو أرقامها. سأقارن السعر ونوع العقار والغرف "
                "والموقع والتوافق بناءً على البيانات المتاحة."
            ),
            "recommendations": []
        }

    if any(term in normalized for term in recommendation_terms):
        prefs = data.preferences or AIChatPreferences()

        # If the student mentions a budget in the message, use it for this
        # search instead of silently ignoring the natural-language number.
        budget_context = (
            "جنيه", "ميزانية", "في حدود", "اقل من", "أقل من",
            "حد أقصى", "حد اقصى", "egp", "budget", "under", "below"
        )
        if any(term in normalized for term in budget_context):
            amounts = [
                float(value.replace(",", ""))
                for value in re.findall(r"\d[\d,]*(?:\.\d+)?", message)
            ]
            if len(amounts) >= 2:
                prefs.min_budget = min(amounts[0], amounts[1])
                prefs.max_budget = max(amounts[0], amounts[1])
            elif len(amounts) == 1:
                prefs.min_budget = 0
                prefs.max_budget = amounts[0]

        if prefs.min_budget > prefs.max_budget:
            raise HTTPException(
                status_code=400,
                detail="Minimum budget cannot exceed maximum budget"
            )

        result = get_ai_recommendations(
            AIRecommendationRequest(
                min_budget=prefs.min_budget,
                max_budget=prefs.max_budget,
                locations=prefs.locations,
                property_type=prefs.property_type,
                min_bedrooms=prefs.min_bedrooms,
                furnishing=prefs.furnishing
            )
        )
        properties = result.get("recommendations", [])

        if any(term in normalized for term in cheapest_terms):
            properties = sorted(
                properties,
                key=lambda item: item.get("monthly_rent", float("inf"))
            )

        properties = properties[:3]
        if not properties:
            answer = (
                "ملقتش عقارات معتمدة تطابق التفضيلات الحالية. جرّب توسّع "
                "الميزانية أو تختار مناطق إضافية."
            )
        elif any(term in normalized for term in cheapest_terms):
            answer = "دي أقل 3 اختيارات سعرًا من العقارات المعتمدة والمتاحة وفقًا لتفضيلاتك:"
        else:
            answer = "حللت العقارات المعتمدة باستخدام نظام التوافق الحالي. دي أفضل الاختيارات لك:"

        return {
            "intent": "property_recommendation",
            "message": answer,
            "algorithm": result.get("algorithm"),
            "recommendations": properties
        }

    return {
        "intent": "general_help",
        "message": (
            "أنا مساعد KEYS Housing. أقدر أساعدك في العثور على سكن مناسب "
            "باستخدام تفضيلاتك، أو ترتيب الاختيارات حسب السعر، أو إرشادك "
            "لاستخدام مخطط المواصلات. جرّب مثلًا: "
            "«رشحلي شقة في حدود 2500 جنيه» أو «عايز أرخص اختيار»."
        ),
        "recommendations": []
    }


@app.get("/api/owner/dashboard")
def owner_dashboard(
    current_user: dict = Depends(get_current_user)
):
    """Owner's own listings and the contact requests students sent them."""
    if current_user["role"] != "Owner":
        raise HTTPException(
            status_code=403,
            detail="Only owner accounts can open the owner dashboard"
        )

    owner_id = current_user["user_id"]
    conn = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                p.PropertyID,
                p.Title,
                p.MonthlyRent,
                p.Status,
                l.City,
                l.District,
                (
                    SELECT COUNT(*)
                    FROM ContactRequests cr
                    WHERE cr.PropertyID = p.PropertyID
                ) AS RequestCount
            FROM Properties p
            INNER JOIN Locations l
                ON p.LocationID = l.LocationID
            WHERE p.OwnerID = ?
            ORDER BY p.CreatedAt DESC
        """, (owner_id,))

        properties = [
            {
                "property_id": row.PropertyID,
                "title": row.Title,
                "monthly_rent": float(row.MonthlyRent),
                "status": row.Status,
                "area": row.District or row.City,
                "request_count": row.RequestCount,
                "images": []
            }
            for row in cursor.fetchall()
        ]

        if properties:
            by_id = {p["property_id"]: p for p in properties}
            marks = ",".join("?" for _ in by_id)
            cursor.execute(f"""
                SELECT PropertyID, ImageURL, IsPrimary
                FROM PropertyImages
                WHERE PropertyID IN ({marks})
                ORDER BY IsPrimary DESC, UploadedAt DESC
            """, list(by_id))
            for img in cursor.fetchall():
                by_id[img.PropertyID]["images"].append(img.ImageURL)

        cursor.execute("""
            SELECT
                cr.RequestID,
                cr.PropertyID,
                p.Title,
                u.FullName AS StudentName,
                u.Email AS StudentEmail,
                cr.Message,
                cr.Status,
                cr.CreatedAt
            FROM ContactRequests cr
            INNER JOIN Properties p
                ON cr.PropertyID = p.PropertyID
            INNER JOIN Users u
                ON cr.StudentID = u.UserID
            WHERE p.OwnerID = ?
            ORDER BY cr.CreatedAt DESC
        """, (owner_id,))

        requests = [
            {
                "request_id": row.RequestID,
                "property_id": row.PropertyID,
                "property_title": row.Title,
                "student_name": row.StudentName,
                "student_email": row.StudentEmail,
                "message": row.Message,
                "status": row.Status,
                "created_at": _iso(row.CreatedAt)
            }
            for row in cursor.fetchall()
        ]

        return {
            "stats": {
                "listings": len(properties),
                "approved": sum(
                    1 for p in properties if p["status"] == "Approved"
                ),
                "requests": len(requests)
            },
            "properties": properties,
            "requests": requests
        }

    except HTTPException:
        raise

    except Exception as error:
        raise _server_error("Could not load the owner dashboard", error)

    finally:
        if conn is not None:
            conn.close()


# ---------------------------------------------------------------------------
# Route planner (BFS / UCS) - uses the SAMPLE graph, not real transport data
# ---------------------------------------------------------------------------
ROUTE_GRAPH = get_sample_graph()


def _route_node(node_id):
    n = ROUTE_GRAPH["nodes"][node_id]
    return {"id": n["id"], "name": n["name"], "ar": n["ar"]}


@app.get("/api/routes/locations")
def route_locations():
    return list_locations(ROUTE_GRAPH)


@app.get("/api/routes/commute")
def route_commute(to: str = Query("uni-epnu", max_length=50)):
    """Fare and travel time from every area to the university."""
    if to not in ROUTE_GRAPH["nodes"]:
        raise HTTPException(status_code=400, detail="Unknown destination")
    return {"to": _route_node(to), "areas": commute_summary(ROUTE_GRAPH, to),
            "notice": ROUTE_GRAPH["notice"]}


@app.get("/api/routes")
def route_between(
    start: str = Query(..., alias="from", max_length=50),
    to: str = Query(..., max_length=50),
    method: str = Query("bfs", max_length=20)
):
    result = find_route(ROUTE_GRAPH, start, to, method)

    if not result["ok"]:
        raise HTTPException(
            status_code=400,
            detail=result["error"]["message"]
        )

    return result

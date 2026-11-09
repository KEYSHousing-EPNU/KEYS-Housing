from fastapi import FastAPI, HTTPException, Depends # type: ignore
from pydantic import BaseModel, Field # type: ignore
from fastapi import FastAPI, HTTPException # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore
from typing import Optional
from app.database import get_connection
from app.algorithms.search import linear_search
from app.algorithms.binary_search import binary_search
from app.algorithms.sorting import bubble_sort
from app.algorithms.sorting import bubble_sort, merge_sort
from app.algorithms.recommendation import calculate_compatibility
from app.auth import router as auth_router
from app.security import get_current_user


app = FastAPI(
    title="KEYS Housing API",
    description="Student Housing Platform API",
    version="1.0.0"
)
app.include_router(auth_router)
class ContactRequestCreate(BaseModel):
    student_id: int = 2
    property_id: int
    message: str = Field(..., min_length=5, max_length=1000)
class AIRecommendationRequest(BaseModel):
    min_budget: float = Field(..., ge=0)
    max_budget: float = Field(..., ge=0)
    locations: list[str] = Field(default_factory=list)
    property_type: str
    min_bedrooms: int = Field(..., ge=0)
    furnishing: str
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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
                "created_at": row.CreatedAt.isoformat(),
                "updated_at": row.UpdatedAt.isoformat(),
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
            conn.close()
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

        result = list(properties.values())
        conn.close()

        return result

    except Exception as error:
        try:
            conn.close()
        except Exception:
            pass

        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve properties: {str(error)}"
        )
    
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
        raise HTTPException(
            status_code=500,
            detail=f"Search failed: {str(error)}"
        )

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
        raise HTTPException(
            status_code=500,
            detail=f"Linear search failed: {str(error)}"
        )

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
        raise HTTPException(
            status_code=500,
            detail=f"Binary search failed: {str(error)}"
        )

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
        raise HTTPException(
            status_code=500,
            detail=f"Bubble sort failed: {str(error)}"
        )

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
        raise HTTPException(
            status_code=500,
            detail=f"Merge sort failed: {str(error)}"
        )

    finally:
        if conn is not None:
            conn.close()
@app.post("/api/contact-requests")
def create_contact_request(data: ContactRequestCreate):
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
        """, (data.student_id,))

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
            data.student_id,
            data.property_id,
            data.message.strip()
        ))

        saved_request = cursor.fetchone()
        conn.commit()

        return {
            "message": "Contact request submitted successfully",
            "request": {
                "request_id": saved_request.RequestID,
                "student_id": data.student_id,
                "student_name": student.FullName,
                "property_id": property_data.PropertyID,
                "property_title": property_data.Title,
                "owner_id": property_data.OwnerID,
                "owner_name": property_data.OwnerName,
                "owner_email": property_data.OwnerEmail,
                "message": data.message.strip(),
                "status": saved_request.Status,
                "created_at": saved_request.CreatedAt.isoformat()
            }
        }

    except HTTPException:
        if conn is not None:
            conn.rollback()
        raise

    except Exception as error:
        if conn is not None:
            conn.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Could not submit contact request: {str(error)}"
        )

    finally:
        if conn is not None:
            conn.close()
@app.get("/api/students/{student_id}/recommendations")
def get_student_recommendations(student_id: int):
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
        raise HTTPException(
            status_code=500,
            detail=f"Recommendation failed: {str(error)}"
        )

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
                "city": {"القنطرة"},
                "district": {"القنطرة"}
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

        # 6. Sort by compatibility score
        recommendations.sort(
            key=lambda item: item["compatibility_score"],
            reverse=True
        )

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
        raise HTTPException(
            status_code=500,
            detail=f"AI recommendation failed: {str(error)}"
        )

    finally:
        if conn is not None:
            conn.close()
@app.get("/api/auth/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    return {
        "message": "Authenticated successfully",
        "user": current_user
    }
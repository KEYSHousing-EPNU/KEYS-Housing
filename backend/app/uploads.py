"""Property photo upload.

    Owner   POST   /api/owner/properties/{id}/images   upload one photo (multipart)
    Owner   DELETE /api/owner/properties/{id}/images   remove one photo

Files are saved in  backend/uploads/properties/  and served by the API under
/uploads/properties/<name>. Only the short URL path is stored in the database
(PropertyImages.ImageURL).

Safety rules (checked on the server, not only in the browser):
  * only the property's own owner can upload or delete
  * the real file type is read from the first bytes (JPEG / PNG / WEBP), the
    file name and the Content-Type header sent by the client are ignored
  * max size and max photos per property
  * the stored name is random, so a client can never choose a path
"""
import logging
import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile  # type: ignore
from pydantic import BaseModel, Field  # type: ignore

from app.database import get_connection
from app.security import require_role

logger = logging.getLogger("keys.uploads")

router = APIRouter()

UPLOAD_ROOT = Path(__file__).resolve().parent.parent / "uploads"
PROPERTY_DIR = UPLOAD_ROOT / "properties"
URL_PREFIX = "/uploads/properties/"

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_IMAGES_PER_PROPERTY = 8


def ensure_upload_dirs() -> None:
    PROPERTY_DIR.mkdir(parents=True, exist_ok=True)


def _detect_extension(head: bytes):
    """Return the file extension for a real JPEG/PNG/WEBP, otherwise None."""
    if head.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    return None


def _owned_property(cursor, property_id: int, user_id: int) -> None:
    cursor.execute(
        "SELECT OwnerID FROM Properties WHERE PropertyID = ?", (property_id,)
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Property not found")
    if row.OwnerID != user_id:
        raise HTTPException(
            status_code=403, detail="You can only change your own properties"
        )


@router.post("/api/owner/properties/{property_id}/images", status_code=201)
async def upload_property_image(
    property_id: int,
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role("Owner")),
):
    # Read at most one byte over the limit, so a huge file is rejected without
    # loading it all into memory.
    data = await file.read(MAX_IMAGE_BYTES + 1)

    if not data:
        raise HTTPException(status_code=400, detail="The file is empty")
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Each photo must be {MAX_IMAGE_BYTES // (1024 * 1024)} MB or smaller",
        )

    extension = _detect_extension(data[:16])
    if extension is None:
        raise HTTPException(
            status_code=400, detail="Only JPG, PNG or WEBP photos are allowed"
        )

    conn = None
    saved_path = None

    try:
        conn = get_connection()
        cursor = conn.cursor()

        _owned_property(cursor, property_id, current_user["user_id"])

        cursor.execute(
            "SELECT COUNT(*) AS N FROM PropertyImages WHERE PropertyID = ?",
            (property_id,),
        )
        existing = cursor.fetchone().N

        if existing >= MAX_IMAGES_PER_PROPERTY:
            raise HTTPException(
                status_code=400,
                detail=f"A property can have at most {MAX_IMAGES_PER_PROPERTY} photos",
            )

        ensure_upload_dirs()
        name = f"{secrets.token_hex(16)}.{extension}"
        saved_path = PROPERTY_DIR / name
        saved_path.write_bytes(data)

        url = f"{URL_PREFIX}{name}"

        cursor.execute(
            """
            INSERT INTO PropertyImages (PropertyID, ImageURL, IsPrimary, UploadedAt)
            VALUES (?, ?, ?, SYSDATETIME())
            """,
            (property_id, url, 1 if existing == 0 else 0),
        )
        conn.commit()
        saved_path = None  # committed: keep the file

        return {
            "image_url": url,
            "is_primary": existing == 0,
            "count": existing + 1,
        }

    except HTTPException:
        if conn is not None:
            conn.rollback()
        raise

    except Exception as error:
        logger.error("Image upload failed: %s", error, exc_info=error)
        if conn is not None:
            try:
                conn.rollback()
            except Exception:
                pass
        raise HTTPException(status_code=500, detail="Could not save the photo")

    finally:
        # Database failed after the file was written: do not leave an orphan.
        if saved_path is not None:
            saved_path.unlink(missing_ok=True)
        if conn is not None:
            conn.close()


class ImageDelete(BaseModel):
    image_url: str = Field(..., max_length=500)


@router.delete("/api/owner/properties/{property_id}/images")
def delete_property_image(
    property_id: int,
    data: ImageDelete,
    current_user: dict = Depends(require_role("Owner")),
):
    if not data.image_url.startswith(URL_PREFIX):
        raise HTTPException(status_code=400, detail="Unknown photo")

    file_name = data.image_url[len(URL_PREFIX):]
    # Never let a crafted value point outside the upload folder.
    if not file_name or "/" in file_name or "\\" in file_name or ".." in file_name:
        raise HTTPException(status_code=400, detail="Unknown photo")

    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()

        _owned_property(cursor, property_id, current_user["user_id"])

        cursor.execute(
            "DELETE FROM PropertyImages WHERE PropertyID = ? AND ImageURL = ?",
            (property_id, data.image_url),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Photo not found")

        # Keep one primary photo: promote the newest remaining one if needed.
        cursor.execute(
            "SELECT COUNT(*) AS N FROM PropertyImages WHERE PropertyID = ? AND IsPrimary = 1",
            (property_id,),
        )
        if cursor.fetchone().N == 0:
            cursor.execute(
                """
                UPDATE PropertyImages SET IsPrimary = 1
                WHERE PropertyID = ? AND ImageURL = (
                    SELECT TOP 1 ImageURL FROM PropertyImages
                    WHERE PropertyID = ? ORDER BY UploadedAt DESC
                )
                """,
                (property_id, property_id),
            )

        conn.commit()
        (PROPERTY_DIR / file_name).unlink(missing_ok=True)
        return {"deleted": True}

    except HTTPException:
        if conn is not None:
            conn.rollback()
        raise

    except Exception as error:
        logger.error("Image delete failed: %s", error, exc_info=error)
        if conn is not None:
            try:
                conn.rollback()
            except Exception:
                pass
        raise HTTPException(status_code=500, detail="Could not delete the photo")

    finally:
        if conn is not None:
            conn.close()

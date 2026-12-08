from fastapi import UploadFile, HTTPException, status
import os

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
    "image/heic-sequence",
    "image/heif-sequence",
}
MAX_FILE_SIZE = 15 * 1024 * 1024  # 15 MB (accommodates high-MP mobile photos)

def validate_image_file(file: UploadFile, contents: bytes):
    filename = (file.filename or "").strip()
    content_type = (file.content_type or "").split(";")[0].strip().lower()
    ext = os.path.splitext(filename.lower())[1] if filename else ""

    has_valid_ext = ext in ALLOWED_EXTENSIONS
    has_valid_mime = content_type in ALLOWED_MIME_TYPES or content_type.startswith("image/")

    if not has_valid_ext and not has_valid_mime:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Invalid file format '{ext or content_type or 'unknown'}'. "
                "Please upload a valid JPG, PNG, WEBP, or HEIC image."
            )
        )
    
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image is too large. Please upload an image under 15 MB."
        )
    
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty."
        )

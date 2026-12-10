import io
import cv2
import numpy as np
from PIL import Image, ImageOps

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass


def prepare_card_image(image_bytes: bytes, max_dim: int = 1400) -> tuple[np.ndarray, bytes]:
    """
    Fast single-pass image preparation:
    - Applies EXIF orientation (critical for phone camera photos)
    - Converts to RGB
    - Resizes down to <= max_dim on longest side (keeps small business card fonts crisp
      while cutting OCR/Vision latency and Cloud Run RAM dramatically)
    - Encodes a compact JPEG payload for Gemini Vision API

    Returns: (rgb_array, jpeg_bytes)
    """
    pil_image = Image.open(io.BytesIO(image_bytes))
    try:
        pil_image = ImageOps.exif_transpose(pil_image)
    except Exception:
        pass

    if pil_image.mode != "RGB":
        pil_image = pil_image.convert("RGB")

    w, h = pil_image.size
    if max(w, h) > max_dim:
        scale = max_dim / float(max(w, h))
        new_w, new_h = max(1, int(w * scale)), max(1, int(h * scale))
        pil_image = pil_image.resize((new_w, new_h), Image.Resampling.LANCZOS)

    rgb_array = np.array(pil_image)

    jpeg_buf = io.BytesIO()
    pil_image.save(jpeg_buf, format="JPEG", quality=88, optimize=True)
    return rgb_array, jpeg_buf.getvalue()


def enhance_for_ocr(rgb_array: np.ndarray) -> np.ndarray:
    """
    Lightweight contrast & sharpening enhancement called lazily ONLY when
    the first local OCR pass returns no text (avoids slow CPU denoising on every scan).
    """
    bgr_img = cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)
    gray = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2GRAY)

    # Local contrast enhancement (CLAHE)
    clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)

    # Edge-preserving bilateral filter (much faster on CPU than fastNlMeansDenoising)
    denoised = cv2.bilateralFilter(enhanced, d=5, sigmaColor=40, sigmaSpace=40)

    # Mild sharpening
    kernel = np.array([[0, -0.5, 0], [-0.5, 3, -0.5], [0, -0.5, 0]], dtype=np.float32)
    sharpened = cv2.filter2D(denoised, -1, kernel)
    return cv2.cvtColor(sharpened, cv2.COLOR_GRAY2BGR)


def process_image(image_bytes: bytes) -> tuple[np.ndarray, np.ndarray]:
    """Backwards-compatible wrapper returning (enhanced_image, original_rgb)."""
    rgb_array, _ = prepare_card_image(image_bytes)
    return enhance_for_ocr(rgb_array), rgb_array

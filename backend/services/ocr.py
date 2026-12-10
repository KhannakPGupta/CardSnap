import logging
from typing import List, Dict, Any
import numpy as np

logger = logging.getLogger("cardsnap.ocr")

_engine = None
_engine_type = None


def get_ocr_engine():
    """
    Initializes the fastest available local OCR engine:
    1. RapidOCR (ONNX Runtime PaddleOCR v4) — ~1.5-3s on CPU, ~40MB, zero PyTorch
    2. EasyOCR (optional local fallback if installed)
    """
    global _engine, _engine_type
    if _engine_type is not None:
        return _engine_type, _engine

    # Preferred local engine: RapidOCR (ONNX Runtime)
    try:
        from rapidocr_onnxruntime import RapidOCR
        logger.info("Initializing RapidOCR (ONNX) engine...")
        _engine = RapidOCR()
        _engine_type = "rapidocr"
        return _engine_type, _engine
    except Exception as e:
        logger.info("RapidOCR not available (%s), checking fallbacks.", e)

    # Secondary fallback: EasyOCR (if installed in local dev venv)
    try:
        import easyocr
        logger.info("Initializing EasyOCR engine...")
        _engine = easyocr.Reader(["en"], gpu=False)
        _engine_type = "easyocr"
        return _engine_type, _engine
    except Exception as e:
        logger.error("Failed to initialize local OCR engine: %s", e)
        raise RuntimeError(f"OCR engine initialization failed: {str(e)}")


def run_ocr(image: np.ndarray) -> List[Dict[str, Any]]:
    """
    Runs local OCR on an input image (numpy array).
    Returns list of dicts:
    [
       {
          "text": str,
          "confidence": float,
          "bbox": [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]
       },
       ...
    ]
    """
    ocr_results: List[Dict[str, Any]] = []
    engine_type, engine = get_ocr_engine()

    try:
        if engine_type == "rapidocr":
            results, _ = engine(image)
            if results:
                for item in results:
                    bbox, text, conf = item
                    clean_text = str(text).strip()
                    if clean_text:
                        bbox_list = (
                            [[int(pt[0]), int(pt[1])] for pt in bbox]
                            if isinstance(bbox, (list, np.ndarray))
                            else []
                        )
                        ocr_results.append(
                            {
                                "text": clean_text,
                                "confidence": float(round(float(conf), 3)),
                                "bbox": bbox_list,
                            }
                        )
        else:
            results = engine.readtext(image)
            for bbox, text, conf in results:
                clean_text = str(text).strip()
                if clean_text:
                    bbox_list = (
                        [[int(pt[0]), int(pt[1])] for pt in bbox]
                        if isinstance(bbox, (list, np.ndarray))
                        else []
                    )
                    ocr_results.append(
                        {
                            "text": clean_text,
                            "confidence": float(round(float(conf), 3)),
                            "bbox": bbox_list,
                        }
                    )
    except Exception as e:
        logger.error("OCR Error using %s: %s", engine_type, e)
        raise RuntimeError(f"OCR processing failed: {str(e)}")

    return ocr_results

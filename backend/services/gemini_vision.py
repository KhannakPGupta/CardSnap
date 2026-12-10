import base64
import json
import logging
import os
import re
from typing import Optional
import requests

from models.contact import ContactScanResult, FieldConfidence

logger = logging.getLogger("cardsnap.gemini_vision")

GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
DEFAULT_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-lite-latest",
]

EXTRACTION_PROMPT = """You are a high-precision business card OCR and structured contact extractor.
Carefully read ALL text visible on the business card image — including logos, headers, multi-column layouts, fine print, and multi-line addresses.

Rules:
1. Never invent, guess, or hallucinate missing information. Leave fields as empty string "" if not present on the card.
2. name: The individual person's full name (e.g. "Aarav Mehta", "Dr. Priya Sharma"). Use clean Title Case if printed in ALL CAPS. Do NOT put the company name here.
3. job_title: The person's designation/role (e.g. "Managing Director", "Founder & CEO", "Head of Operations", "Proprietor").
4. company: The organization / business / firm name, including brand names printed in logos.
5. phone: Extract the primary mobile/phone number with country code if shown (e.g. "+91 98765 43210"). If multiple phone numbers are printed, separate them cleanly with ", " putting the mobile/direct number first.
6. email: Exact email address in lowercase (fix obvious spacing artifacts, never alter characters).
7. website: Company website URL (clean format like "www.example.com" or "https://example.com"). Do NOT put LinkedIn here.
8. linkedin: LinkedIn profile or company page URL if printed on the card.
9. address: Full office/business address joined neatly on one line with commas (plot/building, street/sector/phase, locality, city, state, PIN/ZIP code, country). Include every address line printed on the card.
10. notes: Include any extra useful card metadata NOT already captured above (such as GSTIN, secondary email, fax, WhatsApp-only note, tagline/specialization, or branch city). Leave "" if nothing extra is relevant.
11. confidence: Estimate an honest confidence score from 0.0 to 1.0 for each non-empty field (0.95+ when crisp and unambiguous, 0.70-0.84 when blurry/partially occluded, 0.0 when empty).
12. raw_lines: List every distinct text line/phrase you read from the card in top-to-bottom order.
"""

FIELD_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "value": {"type": "STRING"},
        "confidence": {"type": "NUMBER"},
    },
    "required": ["value", "confidence"],
}

RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "name": FIELD_SCHEMA,
        "job_title": FIELD_SCHEMA,
        "company": FIELD_SCHEMA,
        "phone": FIELD_SCHEMA,
        "email": FIELD_SCHEMA,
        "website": FIELD_SCHEMA,
        "linkedin": FIELD_SCHEMA,
        "address": FIELD_SCHEMA,
        "notes": FIELD_SCHEMA,
        "raw_lines": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
        },
    },
    "required": [
        "name",
        "job_title",
        "company",
        "phone",
        "email",
        "website",
        "linkedin",
        "address",
        "notes",
        "raw_lines",
    ],
}


def get_gemini_api_key() -> Optional[str]:
    key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    return key or None


def is_gemini_configured() -> bool:
    return get_gemini_api_key() is not None


def _get_model_candidates() -> list[str]:
    configured = (os.getenv("GEMINI_MODEL") or "").strip()
    models = []
    if configured:
        models.append(configured)
    for m in DEFAULT_MODELS:
        if m not in models:
            models.append(m)
    return models


def _clean_field(obj: dict, key: str, lowercase: bool = False) -> FieldConfidence:
    raw = obj.get(key)
    if isinstance(raw, dict):
        val = str(raw.get("value") or "").strip()
        try:
            conf = float(raw.get("confidence", 0.95 if val else 0.0))
        except (TypeError, ValueError):
            conf = 0.95 if val else 0.0
    elif isinstance(raw, str):
        val = raw.strip()
        conf = 0.95 if val else 0.0
    else:
        val = ""
        conf = 0.0

    # Strip accidental "null" / "N/A" placeholders
    if val.lower() in {"null", "none", "n/a", "na", "-"}:
        val = ""
        conf = 0.0

    if lowercase and val:
        val = val.lower()

    conf = max(0.0, min(1.0, round(conf, 3))) if val else 0.0
    return FieldConfidence(value=val, confidence=conf)


def _post_process_result(parsed: dict) -> ContactScanResult:
    email_fc = _clean_field(parsed, "email", lowercase=True)
    if email_fc.value:
        email_fc.value = re.sub(r"\s+", "", email_fc.value).rstrip(".")

    website_fc = _clean_field(parsed, "website", lowercase=True)
    if website_fc.value and "linkedin.com" in website_fc.value:
        website_fc = FieldConfidence(value="", confidence=0.0)

    linkedin_fc = _clean_field(parsed, "linkedin")
    if linkedin_fc.value and not linkedin_fc.value.startswith(("http://", "https://")):
        linkedin_fc.value = "https://" + linkedin_fc.value.lstrip("/")

    raw_lines = parsed.get("raw_lines") or []
    raw_ocr = [
        {"text": str(line).strip(), "confidence": 0.98, "bbox": []}
        for line in raw_lines
        if str(line).strip()
    ]

    notes_fc = _clean_field(parsed, "notes")
    if not notes_fc.value:
        notes_fc.confidence = 1.0

    return ContactScanResult(
        name=_clean_field(parsed, "name"),
        job_title=_clean_field(parsed, "job_title"),
        company=_clean_field(parsed, "company"),
        phone=_clean_field(parsed, "phone"),
        email=email_fc,
        website=website_fc,
        linkedin=linkedin_fc,
        address=_clean_field(parsed, "address"),
        notes=notes_fc,
        raw_ocr=raw_ocr,
        card_image_filename="",
    )


def extract_card_with_gemini(jpeg_bytes: bytes, timeout_seconds: int = 18) -> Optional[ContactScanResult]:
    """
    Extracts structured business card fields directly using Gemini Flash Vision API.
    Returns ContactScanResult on success, or None if not configured / failed so caller can fall back.
    """
    api_key = get_gemini_api_key()
    if not api_key:
        return None

    encoded_image = base64.b64encode(jpeg_bytes).decode("ascii")
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": api_key,
    }

    last_error = None
    for model in _get_model_candidates():
        url = GEMINI_API_URL.format(model=model)
        gen_config = {
            "temperature": 0.0,
            "responseMimeType": "application/json",
            "responseSchema": RESPONSE_SCHEMA,
        }
        # Disable thinking tokens on Gemini 2.5 Flash for ultra-low latency (~1.5s)
        if "2.5" in model:
            gen_config["thinkingConfig"] = {"thinkingBudget": 0}

        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "inlineData": {
                                "mimeType": "image/jpeg",
                                "data": encoded_image,
                            }
                        },
                        {"text": EXTRACTION_PROMPT},
                    ]
                }
            ],
            "generationConfig": gen_config,
        }

        try:
            resp = requests.post(url, headers=headers, json=payload, timeout=timeout_seconds)
            if resp.status_code == 404:
                logger.warning("Gemini model '%s' returned 404; trying next candidate.", model)
                last_error = f"404 for {model}"
                continue

            if not resp.ok:
                logger.warning(
                    "Gemini Vision API error (%s) on %s: %s",
                    resp.status_code,
                    model,
                    resp.text[:300],
                )
                last_error = f"HTTP {resp.status_code}"
                # Try next model on 429/5xx as well
                continue

            body = resp.json()
            candidates = body.get("candidates") or []
            if not candidates:
                logger.warning("Gemini Vision returned empty candidates on %s.", model)
                continue

            parts = (candidates[0].get("content") or {}).get("parts") or []
            text_payload = "".join(p.get("text", "") for p in parts).strip()
            if not text_payload:
                logger.warning("Gemini Vision returned empty text payload on %s.", model)
                continue

            parsed = json.loads(text_payload)
            result = _post_process_result(parsed)

            # Verify at least one meaningful field or raw line was extracted
            has_any_data = any(
                [
                    result.name.value,
                    result.company.value,
                    result.phone.value,
                    result.email.value,
                    result.website.value,
                    result.address.value,
                    bool(result.raw_ocr),
                ]
            )
            if not has_any_data:
                logger.warning("Gemini Vision found no text on card; falling back to local OCR.")
                return None

            logger.info("Gemini Vision (%s) extracted card successfully.", model)
            return result

        except Exception as e:
            logger.warning("Gemini Vision call failed on %s: %s", model, e)
            last_error = str(e)
            continue

    logger.error("All Gemini Vision attempts failed (%s); falling back to local OCR.", last_error)
    return None


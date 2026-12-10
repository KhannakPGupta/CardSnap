import re
from typing import List, Dict, Any
from models.contact import ContactScanResult, FieldConfidence

COMMON_JOB_TITLES = [
    "founder", "co-founder", "ceo", "cto", "coo", "cfo", "cio", "cmo",
    "chief executive officer", "chief technology officer", "chief operating officer",
    "chief financial officer", "managing director", "executive director", "director",
    "president", "vice president", "vp", "svp", "evp", "avp", "chairman",
    "general manager", "regional manager", "area manager", "branch manager",
    "operations manager", "product manager", "project manager", "engineering manager",
    "marketing manager", "sales manager", "account manager", "business development manager",
    "manager", "head of engineering", "head of product", "head of sales",
    "head of marketing", "head of operations", "head of finance", "team lead",
    "tech lead", "lead engineer", "senior software engineer", "software engineer",
    "full stack developer", "frontend developer", "backend developer", "developer",
    "engineer", "senior consultant", "consultant", "ui/ux designer", "designer",
    "solution architect", "architect", "managing partner", "senior partner", "partner",
    "associate", "analyst", "executive", "owner", "proprietor", "advocate",
    "chartered accountant", "ca", "principal", "coordinator", "specialist", "advisor",
]

COMPANY_KEYWORDS = [
    "technologies", "technology", "tech", "solutions", "labs", "lab",
    "inc", "pvt", "ltd", "private", "limited", "corp", "corporation",
    "llc", "llp", "opc", "group", "systems", "services", "service",
    "studio", "agency", "software", "global", "enterprises", "enterprise",
    "consulting", "consultants", "advisors", "advisory", "ventures",
    "interactive", "digital", "co", "company", "media", "works",
    "networks", "industries", "industrial", "holdings", "capital",
    "infotech", "traders", "trading", "associates", "brothers", "bros",
    "sons", "exports", "imports", "exim", "logistics", "infra",
    "infrastructure", "pharma", "pharmaceuticals", "hospital", "clinic",
    "healthcare", "builders", "developers", "realty", "estates", "metals",
    "steel", "polymers", "plastics", "packers", "packaging", "textiles",
    "fabrics", "chemicals", "jewellers", "motors", "automobiles", "auto",
    "foods", "agro", "international", "intl", "india", "bharat", "bank",
    "finance", "financial", "securities", "insurance", "logistics", "freight",
    "manufacturing", "mfg", "engineering", "electronics", "electricals",
]

CITY_STATE_KEYWORDS = [
    # Major Indian cities & states
    "chennai", "bangalore", "bengaluru", "mumbai", "bombay", "delhi", "new delhi",
    "hyderabad", "secunderabad", "pune", "kolkata", "calcutta", "ahmedabad",
    "jaipur", "gurgaon", "gurugram", "noida", "greater noida", "faridabad",
    "ghaziabad", "chandigarh", "mohali", "panchkula", "surat", "vadodara",
    "rajkot", "indore", "bhopal", "lucknow", "kanpur", "agra", "varanasi",
    "patna", "ranchi", "bhubaneswar", "coimbatore", "madurai", "kochi", "cochin",
    "trivandrum", "thiruvananthapuram", "visakhapatnam", "vizag", "nagpur",
    "nashik", "thane", "navi mumbai", "ludhiana", "amritsar", "jalandhar",
    "dehradun", "guwahati", "mysuru", "mysore", "mangalore", "goa", "panaji",
    "maharashtra", "karnataka", "tamil nadu", "telangana", "andhra pradesh",
    "gujarat", "rajasthan", "uttar pradesh", "madhya pradesh", "west bengal",
    "punjab", "haryana", "kerala", "bihar", "odisha", "assam", "jharkhand",
    # Common Indian & global locality/street words
    "street", "st", "road", "rd", "marg", "avenue", "ave", "boulevard", "blvd",
    "lane", "cross", "main", "floor", "flr", "building", "bldg", "tower",
    "towers", "plaza", "complex", "chamber", "chambers", "arcade", "park",
    "centre", "center", "suite", "office", "shop", "plot", "sector", "phase",
    "block", "pocket", "nagar", "vihar", "enclave", "colony", "extension",
    "extn", "chowk", "bazar", "bazaar", "market", "industrial area", "okhla",
    "connaught", "bandra", "andheri", "powai", "bkc", "whitefield", "koramangala",
    "indiranagar", "electronic city", "hitech city", "banjara hills", "salt lake",
    # Global hubs
    "india", "usa", "uk", "uae", "dubai", "abu dhabi", "singapore", "london",
    "new york", "california", "san francisco", "texas", "toronto", "sydney",
    "melbourne", "hong kong", "tokyo", "germany", "france",
]


def _split_compound_segments(lines: List[str], confidences: List[float]):
    """
    Splits lines joined by explicit visual separators ('|', '•', ' / ') so merged
    multi-column OCR lines don't drop phone numbers, emails, or websites.
    """
    seg_lines = []
    seg_confs = []
    for text, conf in zip(lines, confidences):
        # Preserve URLs like linkedin.com/in/user when splitting
        if any(sep in text for sep in ["|", "•"]):
            parts = re.split(r"\s*[|•]\s*", text)
            for p in parts:
                p = p.strip()
                if p:
                    seg_lines.append(p)
                    seg_confs.append(conf)
        else:
            seg_lines.append(text)
            seg_confs.append(conf)
    return seg_lines, seg_confs


def extract_contact_info(ocr_items: List[Dict[str, Any]]) -> ContactScanResult:
    """
    Smart structured contact extractor for local OCR fallback (RapidOCR / EasyOCR).
    Handles multi-phone lines, broad Indian/global addresses, Indian business suffixes,
    and merged multi-column lines.
    """
    raw_lines = [item["text"].strip() for item in ocr_items if item.get("text")]
    raw_confs = [item.get("confidence", 0.9) for item in ocr_items if item.get("text")]

    lines, confidences = _split_compound_segments(raw_lines, raw_confs)

    extracted = {
        "name": {"value": "", "confidence": 0.0},
        "job_title": {"value": "", "confidence": 0.0},
        "company": {"value": "", "confidence": 0.0},
        "phone": {"value": "", "confidence": 0.0},
        "email": {"value": "", "confidence": 0.0},
        "website": {"value": "", "confidence": 0.0},
        "linkedin": {"value": "", "confidence": 0.0},
        "address": {"value": "", "confidence": 0.0},
        "notes": {"value": "", "confidence": 1.0},
    }

    used_line_indices = set()

    def strip_label(text: str) -> str:
        return re.sub(
            r"^(website|web|site|url|email|e-mail|mail|phone|tel|telephone|mobile|mob|cell|ph|office|direct|whatsapp|linkedin|address|addr|location|notes)\s*[:.\-]\s*",
            "",
            text,
            flags=re.IGNORECASE,
        ).strip()

    # 1. EMAIL EXTRACTION
    email_regex = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", re.IGNORECASE)
    for idx, text in enumerate(lines):
        cleaned_text = strip_label(text)
        # Fix common OCR space around @
        compact = re.sub(r"\s*@\s*", "@", cleaned_text)
        match = email_regex.search(compact)
        if match:
            clean_email = match.group(0).lower().rstrip(".")
            extracted["email"] = {
                "value": clean_email,
                "confidence": min(0.99, confidences[idx] if idx < len(confidences) else 0.95),
            }
            used_line_indices.add(idx)
            break

    # 2. LINKEDIN EXTRACTION
    for idx, text in enumerate(lines):
        cleaned_text = strip_label(text)
        lower = cleaned_text.lower()
        if "linkedin" in lower or "linkedln" in lower or "linkdin" in lower:
            normalized = re.sub(
                r"linked[il1]n[\s.]*com[\s./]*(?:in|linl|lin|1n|company)[\s./]*",
                "linkedin.com/in/",
                lower,
            )
            match = re.search(r"linkedin\.com/(?:in|company)/[a-zA-Z0-9_.-]+", normalized)
            if match:
                extracted["linkedin"] = {
                    "value": "https://www." + match.group(0).rstrip("."),
                    "confidence": 0.95,
                }
                used_line_indices.add(idx)
                break

    # 3. WEBSITE EXTRACTION
    url_regex = re.compile(
        r"(?:https?://)?(?:www\.)[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?(?:/[^\s]*)?",
        re.IGNORECASE,
    )
    domain_regex = re.compile(
        r"(?:https?://)?(?![^/]*@)[a-zA-Z0-9-]+\.(?:com|org|net|io|co|in|co\.in|org\.in|ai|tech|dev|solutions|app|me|biz|info|group|global)(?:/[^\s]*)?",
        re.IGNORECASE,
    )

    for idx, text in enumerate(lines):
        if idx in used_line_indices or "@" in text:
            continue
        cleaned_text = strip_label(text)
        normalized_web = re.sub(
            r"\b(www)[\s.]([a-zA-Z0-9-]+)[\s.](com|org|net|io|co|in|ai|tech|dev)\b",
            r"\1.\2.\3",
            cleaned_text,
            flags=re.IGNORECASE,
        )
        normalized_web = re.sub(
            r"\b([a-zA-Z0-9-]+)\s+(com|org|net|io|co|in|ai|tech|dev)\b",
            r"\1.\2",
            normalized_web,
            flags=re.IGNORECASE,
        )

        match = url_regex.search(normalized_web) or domain_regex.search(normalized_web)
        if match:
            site = match.group(0).lower().rstrip(".")
            if "linkedin" not in site:
                if not site.startswith(("http://", "https://")) and not site.startswith("www."):
                    site = "www." + site
                extracted["website"] = {"value": site, "confidence": 0.92}
                used_line_indices.add(idx)
                break

    # 4. PHONE EXTRACTION (supports multiple phones on the same line!)
    phone_pattern = re.compile(
        r"(?:\+|00)?\d{1,3}[\s.-]?\(?\d{2,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,5}|\b\d{10,12}\b"
    )
    found_phones: List[str] = []
    phone_conf = 0.0

    for idx, text in enumerate(lines):
        if idx in used_line_indices:
            continue
        # Skip lines that clearly look like GSTIN/CIN/registration IDs
        if re.search(r"\b(gst|gstin|cin|pan|tin)\b", text, re.IGNORECASE):
            continue

        has_phone_keyword = bool(
            re.search(r"\b(tel|telephone|mobile|mob|cell|phone|ph|call|office|direct|whatsapp|m|t|o)\b[:.\-\s]", text, re.IGNORECASE)
        )

        line_matched = False
        for m in phone_pattern.finditer(text):
            raw_phone = m.group(0).strip()
            digits = re.sub(r"\D", "", raw_phone)
            # Exclude 6-digit PIN codes or short numbers; valid phones have 8-15 digits
            if 8 <= len(digits) <= 15:
                # Require phone context, '+', '-', or >= 10 digits to avoid street/plot numbers
                if has_phone_keyword or "+" in raw_phone or "-" in raw_phone or len(digits) >= 10:
                    normalized_phone = re.sub(r"\s+", " ", raw_phone).strip(" -.")
                    if normalized_phone not in found_phones:
                        found_phones.append(normalized_phone)
                        phone_conf = max(phone_conf, 0.94 if has_phone_keyword else 0.87)
                        line_matched = True

        # Only consume the line if it doesn't also contain address words
        if line_matched:
            lower_line = text.lower()
            has_address_hint = any(
                re.search(rf"\b{re.escape(kw)}\b", lower_line)
                for kw in ["road", "street", "sector", "phase", "floor", "nagar", "delhi", "mumbai", "bengaluru", "bangalore"]
            )
            if not has_address_hint:
                used_line_indices.add(idx)

    if found_phones:
        extracted["phone"] = {
            "value": ", ".join(found_phones[:2]),
            "confidence": phone_conf,
        }

    # 5. JOB TITLE EXTRACTION
    title_found_idx = -1
    for idx, text in enumerate(lines):
        if idx in used_line_indices:
            continue
        clean_lower = text.lower()
        for title in COMMON_JOB_TITLES:
            if re.search(rf"\b{re.escape(title)}\b", clean_lower):
                extracted["job_title"] = {"value": text.strip(), "confidence": 0.90}
                used_line_indices.add(idx)
                title_found_idx = idx
                break
        if title_found_idx != -1:
            break

    # 6. COMPANY EXTRACTION
    for idx, text in enumerate(lines):
        if idx in used_line_indices:
            continue
        clean_lower = text.lower()
        if "& co" in clean_lower or any(
            re.search(rf"\b{re.escape(kw)}\b", clean_lower) for kw in COMPANY_KEYWORDS
        ):
            extracted["company"] = {"value": text.strip(), "confidence": 0.88}
            used_line_indices.add(idx)
            break

    # 7. NAME EXTRACTION
    name_candidate_idx = -1

    if title_found_idx > 0 and (title_found_idx - 1) not in used_line_indices:
        if is_valid_name(lines[title_found_idx - 1]):
            name_candidate_idx = title_found_idx - 1

    if name_candidate_idx == -1:
        for idx in range(min(6, len(lines))):
            if idx in used_line_indices:
                continue
            if is_valid_name(lines[idx]):
                name_candidate_idx = idx
                break

    if name_candidate_idx != -1:
        raw_name = lines[name_candidate_idx].strip()
        if raw_name.isupper():
            raw_name = raw_name.title()
        extracted["name"] = {"value": raw_name, "confidence": 0.89}
        used_line_indices.add(name_candidate_idx)

    # Company fallback: top unused non-numeric, non-address text line
    if not extracted["company"]["value"]:
        for idx in range(min(5, len(lines))):
            if idx in used_line_indices:
                continue
            cand_text = lines[idx].strip()
            lower_cand = cand_text.lower()
            looks_like_addr = any(
                re.search(rf"\b{re.escape(kw)}\b", lower_cand) for kw in CITY_STATE_KEYWORDS
            )
            if (
                len(cand_text) > 2
                and not looks_like_addr
                and not re.search(r"\d", cand_text)
                and not any(c in cand_text for c in ["@", ":", "/"])
            ):
                extracted["company"] = {"value": cand_text, "confidence": 0.72}
                used_line_indices.add(idx)
                break

    # 8. ADDRESS EXTRACTION (broad city/state/locality + 6-digit PIN / 5-digit ZIP + adjacent line capture)
    address_indices = set()
    for idx, text in enumerate(lines):
        if idx in used_line_indices:
            continue
        clean_lower = text.lower()
        has_geo = any(re.search(rf"\b{re.escape(kw)}\b", clean_lower) for kw in CITY_STATE_KEYWORDS)
        has_pin = bool(re.search(r"\b[1-9]\d{5}\b", text)) or bool(re.search(r"\b\d{5}(?:-\d{4})?\b", text))
        has_street_num = bool(re.search(r"\b(?:no\.?|plot|flat|shop|unit|suite|floor|bldg|g-\d+|f-\d+|a-\d+|b-\d+|c-\d+)\b", clean_lower))
        if has_geo or has_pin or has_street_num:
            address_indices.add(idx)

    if address_indices:
        ordered_addr = [strip_label(lines[i]) for i in sorted(address_indices)]
        ordered_addr = [p for p in ordered_addr if p]
        extracted["address"] = {"value": ", ".join(ordered_addr), "confidence": 0.84}
        used_line_indices.update(address_indices)

    return ContactScanResult(
        name=FieldConfidence(**extracted["name"]),
        job_title=FieldConfidence(**extracted["job_title"]),
        company=FieldConfidence(**extracted["company"]),
        phone=FieldConfidence(**extracted["phone"]),
        email=FieldConfidence(**extracted["email"]),
        website=FieldConfidence(**extracted["website"]),
        linkedin=FieldConfidence(**extracted["linkedin"]),
        address=FieldConfidence(**extracted["address"]),
        notes=FieldConfidence(**extracted["notes"]),
        raw_ocr=ocr_items,
    )


def is_valid_name(text: str) -> bool:
    """Helper to check if a string is a plausible person's name."""
    text = text.strip()
    if not text or len(text) < 2 or len(text) > 45:
        return False
    if re.search(r"\d", text) or "@" in text or "www." in text or ".com" in text or ".in" in text:
        return False
    lower = text.lower()
    if any(re.search(rf"\b{re.escape(kw)}\b", lower) for kw in COMPANY_KEYWORDS):
        return False
    if any(re.search(rf"\b{re.escape(title)}\b", lower) for title in COMMON_JOB_TITLES):
        return False
    words = text.split()
    return 1 <= len(words) <= 4

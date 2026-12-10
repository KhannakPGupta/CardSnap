# 📇 CardSnap — Executive Business Card Scanner & Contact Workspace

<p align="center">
  <img src="https://img.shields.io/badge/OCR-Gemini%20Vision%20%7C%20RapidOCR%20ONNX-7F1D3A?style=for-the-badge&logo=google" alt="Hybrid OCR Engine" />
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%7C%20Vite%20%7C%20Tailwind%20v4-18181B?style=for-the-badge&logo=react" alt="Frontend" />
  <img src="https://img.shields.io/badge/Backend-FastAPI%20%7C%20Cloud%20Run-2F6B4F?style=for-the-badge&logo=fastapi" alt="Backend" />
  <img src="https://img.shields.io/badge/Storage-Google%20Sheets%20%7C%20Excel%20%7C%20vCard-0F766E?style=for-the-badge&logo=googlesheets" alt="Storage" />
</p>

> **Turning stacks of physical business cards into a clean, searchable, cloud-synced contact workspace in under 3 seconds.**
>
> 🔗 **Live App:** [cardsnap-delta.vercel.app](https://cardsnap-delta.vercel.app/)

---

## 👨‍💼 The Origin Story: Automating for Prafhul Gupta

> [!NOTE]
> **CardSnap was inspired by a real-world business need.**
> My father, **Prafhul Gupta**, is a businessman who frequently returns from conferences with stacks of physical business cards. Historically, he had to sit down and manually type every name, phone number, email, and address into spreadsheets—a tedious, slow, and exhausting chore.
>
> This application was built to automate that entire process. By replacing hours of manual entry with a ~3-second scanner, CardSnap handles camera capture, structured extraction, duplicate resolution, and continuous Google Sheets syncing automatically, giving business owners their time back.

---

## 🚀 Key Features

- **⚡ Hybrid Vision & OCR Pipeline (~2–3s per card):**
  - **Primary:** **Gemini 3.5 Flash Lite Vision** with strict JSON schema output for high-accuracy extraction across stylized logos, multi-column layouts, multiple phone numbers, and full multi-line Indian & international addresses.
  - **Automatic Local Fallback:** **RapidOCR (ONNX PaddleOCR)** + custom multi-field parser runs locally on CPU (~2–4s) with zero downtime if the Gemini API key is unset or rate-limited.
- **📱 Mobile-First Camera & Upload Flow:**
  - Instant **Take Photo** (`capture="environment"`), live **Webcam Viewfinder**, and file upload supporting **JPG, PNG, WEBP, and mobile HEIC/HEIF**.
  - Client-side EXIF orientation & canvas optimization compresses 12–50 MP phone photos to compact JPEGs before upload, paired with side-by-side card verification during review.
- **💼 Executive Split-View Workspace:**
  - Clean Swiss-corporate light UI with a unified 2-tier navigation bar, connected 4-action command deck, **Master-Detail Split View** (with 1-click Call, Email, vCard, Edit, and Delete), and **Card Grid** toggle.
- **🔀 Smart Duplicate Merge:**
  - Runs pairwise **Union-Find** clustering across contacts matching on email, phone number, or fuzzy name similarity (`>= 0.85`), with a field-by-field conflict resolution wizard.
- **🗺️ Contact Location Map:**
  - Geocodes office addresses via OpenStreetMap Nominatim (with localStorage caching and progressive fallback) and plots contacts on a clean Carto Positron interactive map.
- **📊 Network Analytics & Multi-Ledger Google Sheets Sync:**
  - Tracks organization distribution and contact completeness metrics, lets you hot-swap/archive/rename Google Sheets tabs directly from the header or Ledgers view, and exports **Excel (`.xlsx`)** and **vCard (`.vcf`)** files in 1 click.

---

## 🛠 Tech Stack & Architecture

```text
   FRONTEND (Vercel)              BACKEND (Google Cloud Run)          EXTRACTION PIPELINE
┌──────────────────────┐        ┌──────────────────────────┐        ┌──────────────────────────┐
│ React 19 + Vite      │        │ FastAPI + Uvicorn        │        │ Primary: Gemini Vision   │
│ Tailwind CSS v4      │ ◀────▶ │ Pillow / pillow-heif     │ ◀────▶ │   (3.5 Flash Lite JSON)  │
│ Leaflet (Positron)   │  REST  │ OpenCV + OpenPyXL        │        │ Fallback: RapidOCR ONNX  │
│ Client Canvas Resize │        │ gspread (Google Sheets)  │        │   + Heuristic Extractor  │
└──────────────────────┘        └──────────────────────────┘        └──────────────────────────┘
```

```mermaid
graph TD
    User(["Physical Business Card"]) -->|"Take Photo / Upload / Webcam"| UI["React Frontend Workspace"]
    UI -->|"Client EXIF + Resize (<=1600px)"| API["POST /api/scan (FastAPI on Cloud Run)"]

    subgraph Pipeline ["Hybrid Extraction Engine"]
        API --> Prep["Pillow / HEIF EXIF & Resize (<=1400px)"]
        Prep --> Gemini["Gemini 3.5 Flash Lite Vision (Structured JSON)"]
        Gemini -.->|"Fallback if unset or unavailable"| Rapid["RapidOCR ONNX + Smart Extractor"]
    end

    Gemini --> Review["Side-by-Side Verification Form"]
    Rapid --> Review
    Review -->|"POST /api/save-contact"| Save["Save & Deduplication Layer"]

    subgraph Storage ["Cloud Storage & Exports"]
        Save --> GSheets["Google Sheets (Multi-Tab Ledgers)"]
        GSheets --> Exports["1-Click Excel (.xlsx) & vCard (.vcf)"]
    end
```

### Engineering & Performance Evolution
- **Container & Cold-Start Optimization:** Replaced CPU-only PyTorch + EasyOCR (`~2.5 GB` image, `30–120s` per scan on 2 vCPU) with a hybrid **Gemini Vision + RapidOCR (ONNX)** backend (`~220 MB` image, **~2.9s** end-to-end live scan latency on Cloud Run).
- **Resilient Cloud UX:** Added exponential-backoff cold-start retries on read/scan APIs, ref-counted mobile modal scroll locking, and automatic fallback between Vision API models and local ONNX OCR.

---

## ⚡ Quick Start & Local Setup

### 1. 1-Click Launch (Windows)
Double-click the launcher script in the root directory:
```bash
./run-project.bat
```
*This launches the FastAPI backend (`http://localhost:8000`) and React frontend (`http://localhost:5173`).*

### 2. Manual Installation

> [!IMPORTANT]
> Make sure you have **Node.js v18+** and **Python v3.10+** installed.

#### A. Backend Setup
```bash
cd backend
python -m venv venv

# Activate Virtual Environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Fill in GOOGLE_SHEET_ID, credentials.json, and (optionally) GEMINI_API_KEY
uvicorn main:app --reload --port 8000
```

#### B. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Navigate to **`http://localhost:5173`** in your browser.

---

## ☁️ Production Deployment (Vercel + Google Cloud Run)

- **Frontend:** Deployed on **Vercel** (`frontend/`), connecting directly to the Cloud Run backend (configurable via `VITE_API_BASE_URL`).
- **Backend:** Containerized via `backend/Dockerfile` and deployed on **Google Cloud Run** (`asia-south2`, `min-instances=0` for Always Free efficiency).

### Cloud Run Environment Variables & Secrets

Do **not** copy service-account keys or API keys into the Docker image or commit them to Git. Store your Google service-account JSON in **Google Secret Manager**, mount it at `/secrets/google/credentials.json`, and configure these Cloud Run environment variables:

```text
GOOGLE_SERVICE_ACCOUNT_FILE=/secrets/google/credentials.json
GOOGLE_SHEET_ID=your_google_sheet_id
GEMINI_API_KEY=your_google_ai_studio_free_tier_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Example deployment commands:
```bash
gcloud secrets create cardsnap-google-credentials --data-file=backend/credentials.json
gcloud secrets add-iam-policy-binding cardsnap-google-credentials \
    --member="serviceAccount:CLOUD_RUN_RUNTIME_SERVICE_ACCOUNT" \
    --role="roles/secretmanager.secretAccessor"

gcloud run services update cardsnap-backend --region=asia-south2 \
    --update-secrets=/secrets/google/credentials.json=cardsnap-google-credentials:latest \
    --update-env-vars=GOOGLE_SERVICE_ACCOUNT_FILE=/secrets/google/credentials.json,GOOGLE_SHEET_ID=your_google_sheet_id,GEMINI_API_KEY=your_gemini_api_key,GEMINI_MODEL=gemini-3.5-flash-lite
```

> [!TIP]
> To keep Gemini API usage strictly on the **Free Tier ($0)**, create your `GEMINI_API_KEY` at [Google AI Studio](https://aistudio.google.com/apikey) inside a separate unbilled project. Verify active OCR engine status anytime at `GET /api/health`. The target Google Sheet must be shared with your service account email.

---

## 📝 Active Ledger Format (Google Sheets & Excel)

When a contact is saved, CardSnap formats headers and appends rows continuously to the active worksheet tab (`Active Contacts`):

| Name | Job Title | Company | Phone | Email | Website | LinkedIn | Address | Notes | Date Added |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Aarav Mehta | Technology Director | Apex Solutions | +91 98765 43210 | aarav@apexsolutions.com | www.apexsolutions.com | linkedin.com/in/aaravm | Sector 62, Noida, UP | Met at annual tech summit | 16/08/2026 |
| Priya Sharma | Head of Operations | Zen Logistics | +91 91234 56789 | priya@zenlogistics.in | www.zenlogistics.in | - | Okhla Phase 3, New Delhi | Key lead for Delhi routes | 16/08/2026 |

- **Append-Only & Multi-Tab Archiving:** Previously stored contacts are never overwritten; starting a new sheet archives the current tab automatically.
- **1-Click Export:** Download any active or archived ledger as **Excel (`.xlsx`)** or **vCard (`.vcf`)** directly from the workspace.

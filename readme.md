# Document Quality Guardian – AI-Powered Document Verification System

> **Tagline:** Verify before you submit, not after you get rejected.

## Team

- **Team Name:** Three.js
- **Team Members:**
  - Aanshikesh Rawat
  - Harsh Vardhan
  - Isha Khandelwal

---

## Problem Statement Chosen

**Problem Statement 1: Document Quality Guardian – AI-Powered Document Verification System**

During customer onboarding, customers frequently submit problematic documents that cause repeated submissions, heavy manual verification overhead, onboarding delays, and a poor customer experience. We break this down into **three focused subproblems**—solving **one with AI** and **two without AI**:

1. **Subproblem 1: Wrong Document Detection (AI-Powered — Gemini Vision API)**
   - **Problem:** Customers upload the wrong document in a requested category (e.g., uploading a PAN card instead of an address proof).
   - **Solution:** Use **Gemini Vision API** to analyze the uploaded document, identify its actual document category, compare the predicted category with the requested category, and explain any mismatch to the user.
2. **Subproblem 2: Blurry or Poor-Quality Documents (Without AI — Python + OpenCV)**
   - **Problem:** Customers upload blurry, dark, cropped, or low-resolution documents that cannot be properly reviewed.
   - **Solution:** Use **Python + OpenCV** traditional image-processing techniques to check image resolution, blur (Laplacian variance method), brightness/contrast, and image dimensions, then display a clear message explaining what needs improvement.
3. **Subproblem 3: Missing or Expired Document Information (Without AI — Rule-Based Validation)**
   - **Problem:** Customers submit documents with missing mandatory information or expired validity dates.
   - **Solution:** Apply predefined **JavaScript/TypeScript & Python rule-based validation** (conventional programming logic, regular expressions, date comparisons, and deterministic OCR text extraction) to check required fields against a configured checklist, validate date formats, compare expiry dates with the current date, and verify whether mandatory fields are empty.

---

## Solution Summary

**Document Quality Guardian** is a pre-submission document verification layer that combines deterministic checks (without AI) and targeted multimodal AI (Gemini Vision API) to inspect documents before final submission:

- **Deterministic Image Quality Gate (No AI):** Python + OpenCV checks resolution, Laplacian blur variance, brightness/contrast, and dimensions before any AI call is made.
- **Deterministic Rule & Expiry Validation (No AI):** Rule-based validators in TypeScript/Python (backed by Tesseract OCR text extraction and regex/date logic) verify mandatory checklist fields, date formats, and expiry dates against the current date.
- **AI Document Category Detection (AI-Powered):** Gemini Vision API identifies the uploaded document's category, compares it against the requested category, and explains any mismatch in plain language.

Each submission receives a **Document Readiness Score** (`Accepted`, `Review`, or `Rejected`) along with actionable correction feedback. Administrators can also configure **Dynamic Verification Rules** per document category (e.g., Aadhaar card, PAN card, Income certificate, Bank statement, Address proof, Agreement, Passport, Academic certificate) without modifying application code.

---

## Technology Stack

| Component | Technology | Planned Location |
| --- | --- | --- |
| Frontend | Next.js, React, Tailwind CSS, Shadcn UI | `frontend/` |
| Backend API & Rule-Based Validation (Without AI) | Node.js, Express.js, TypeScript (Regex, Date & Checklist Rules) | `backend/` |
| Image Quality & OCR Service (Without AI) | Python, OpenCV (Laplacian Blur, Brightness, Contrast, Dimensions), Tesseract OCR | `ai-service/` |
| Wrong Document Detection (AI-Powered) | Gemini Vision API (Category Identification & Mismatch Explanation) | `backend/src/services/gemini-vision.service.ts` |
| Database & File Storage | Supabase (PostgreSQL + Storage) | `database/`, `backend/src/config/supabase.ts` |
| Authentication | Clerk | `frontend/middleware.ts`, `backend/src/middleware/auth.middleware.ts` |
| Containerization | Docker Compose | `docker-compose.yml` |

---

## Setup & Run Instructions

> **Note:** At the current stage of the repository, only the directory and file structure has been scaffolded (all source, configuration, SQL, and Docker files are empty placeholders). The instructions below describe the prerequisites and intended startup workflow once the service implementations and manifests are populated.

### Prerequisites
- **Node.js** (v18+ recommended) and `npm`
- **Python** (3.10+) and `pip`
- **Tesseract OCR** binary installed on the system
- **Docker & Docker Compose** (optional, for containerized runs)
- Configured accounts/keys for **Supabase**, **Clerk**, and **Google Gemini API**

### Environment Variables
Populate the `.env` files from the planned examples before running:
- `frontend/.env.example` → `frontend/.env.local` (Clerk keys, Supabase URL/anon key, backend API URL)
- `backend/.env.example` → `backend/.env` (Port, Supabase service credentials, Gemini API key, AI service URL, Clerk secret)
- `ai-service/.env.example` → `ai-service/.env` (Service port, Tesseract/OpenCV settings)

### Intended Local Run Steps (Once Implemented)
1. **Database:** Apply the SQL migrations in `database/migrations/` (`001` through `005`) and seed default rules from `database/seeds/default_verification_rules.sql` in Supabase/PostgreSQL.
2. **AI Service (`ai-service/`):**
   ```bash
   cd ai-service
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
3. **Backend (`backend/`):**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
4. **Frontend (`frontend/`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. **Docker Compose (Alternative):**
   ```bash
   docker compose up --build
   ```

---

## What Is Implemented vs. Simulated or Mocked

### Currently Implemented
- **Repository & Architecture Scaffold:** A structured multi-service layout across:
  - `frontend/` (Next.js app routes for auth, onboarding dashboard, document detail view, consistency matrix, admin review queue, and dynamic rule builder)
  - `backend/` (Express controllers, routes, middleware, rule evaluator, category validators for quality, relevance, completeness, authority, validity, and suspicious checks, plus readiness-score and consistency services)
  - `ai-service/` (Python service modules for preprocessing, OpenCV image quality detection, Tesseract OCR extraction, and tampering detection)
  - `database/` (5 migration files and 1 default rules seed file)
  - `docker-compose.yml`

### Not Yet Implemented (Empty Placeholders)
- All source code files, `package.json`, `requirements.txt`, `tsconfig.json`, `docker-compose.yml`, `.env.example` files, and SQL migration/seed files are currently **0-byte placeholders**.
- **Simulated / Mocked Functionality:** None yet—no mock data, stubbed API responses, or live integrations (OpenCV, Tesseract OCR, Gemini Vision, Supabase, Clerk) are implemented in code at this stage.

---

## Assumptions

1. **Readable Input Formats:** Customers upload standard image or PDF files with sufficient resolution for OCR and Vision analysis.
2. **External Service Availability:** Gemini Vision API, Supabase (PostgreSQL + Storage), and Clerk authentication are reachable and within configured rate/quota limits.
3. **Rule Configuration:** Each supported document category has accurate verification rules seeded or configured in the database (`default_verification_rules.sql` / Admin Rules UI).
4. **Accurate System Time:** The backend server relies on an accurate system clock/timezone when checking document issue dates, expiry dates, and maximum permitted age.
5. **Cross-Document Overlap:** Cross-document consistency checks assume multiple uploaded documents within the same onboarding session share comparable identity fields (such as name, date of birth, address, or ID number).

---

## Known Limitations

1. **Scaffold-Only State:** The repository currently contains only the folder and file structure; the application cannot be built, tested, or executed until the placeholder files are implemented.
2. **OCR & Vision Sensitivity:** Tesseract OCR and Vision models can produce extraction errors on documents with heavy glare, skew, handwritten annotations, low DPI, or regional scripts.
3. **No Official Registry Verification:** Suspicious-document and authority checks rely on visual/text heuristics (e.g., font inconsistencies, stamp/signature presence) and do not verify documents against external government databases (such as UIDAI or Income Tax/PAN registries).
4. **Rule Maintenance Overhead:** Non-standard or newly introduced document formats require administrators to configure custom rules or fall back to manual review.
5. **Processing Latency & API Cost:** Running OpenCV, Tesseract OCR, and Gemini Vision sequentially on multi-page documents increases per-upload latency and external API usage costs.




Aanshikesh Rawat -  Backend + database
Harsh Vardhan  - Ai-Service and microservices
Isha Khandelwal - FrontEnd
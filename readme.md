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

During customer onboarding, customers frequently submit documents that are:
- Blurry, cropped, or unreadable.
- Irrelevant to the requested document category.
- Incomplete or missing important pages, photographs, or mandatory fields.
- Missing required signatures, official stamps, seals, or issuing authority details.
- Expired or older than the permitted duration.
- Inconsistent with information provided in other submitted documents.

These issues cause repeated submissions, heavy manual verification overhead, onboarding delays, and a poor customer experience.

---

## Solution Summary

**Document Quality Guardian** is an AI-powered pre-submission document verification layer. Instead of accepting uploads blindly and rejecting them later, the system analyzes each document in real time across quality, relevance, completeness, signature/authority presence, date validity, cross-document consistency, and suspicious formatting.

Each submission receives a **Document Readiness Score** (`Accepted`, `Review`, or `Rejected`) along with an **AI-Powered Correction Assistant** that explains exactly what is wrong and how to fix it before final submission. Administrators can also configure **Dynamic Verification Rules** per document category (e.g., Aadhaar card, PAN card, Income certificate, Bank statement, Address proof, Agreement, Passport, Academic certificate) without modifying application code.

---

## Technology Stack

| Component | Technology | Planned Location |
| --- | --- | --- |
| Frontend | Next.js, React, Tailwind CSS, Shadcn UI | `frontend/` |
| Backend API & Rule Engine | Node.js, Express.js, TypeScript | `backend/` |
| Image Quality & OCR Service | Python, OpenCV, Tesseract OCR | `ai-service/` |
| Document Understanding | Gemini Vision API | `backend/src/services/gemini-vision.service.ts` |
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

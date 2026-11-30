# Document Quality Guardian — Stage 2: System & AI Design

> **Tagline:** *Verify before you submit, not after you get rejected.*  
> **Document Path:** `/docs/02-design.md`  
> **Target Repository:** `hcltech` (Next.js + Express.js + Python/OpenCV/Tesseract + Supabase + Clerk + Gemini Vision API)  
> **Team:** Three.js (Aanshikesh Rawat, Harsh Vardhan, Isha Khandelwal)

---

## 1. Executive Summary & Product Decisions

### 1.1 Core Philosophy: "Shift-Left" Pre-Submission Verification (1 AI + 2 Non-AI Subproblems)
Traditional onboarding pipelines accept whatever files a customer uploads and reject them days later during manual back-office review. This causes repeated submissions, heavy manual verification overhead, prolonged onboarding turnarounds, and customer frustration.

**Document Quality Guardian** introduces a **real-time pre-submission verification layer** designed around **three focused subproblems**—solving **one with AI** and **two strictly without AI**:
1. **Subproblem 1 — Wrong Document Detection (AI-Powered):** Uses **Gemini Vision API** to analyze the uploaded document, identify its document category, compare the predicted category with the requested category (e.g., PAN card uploaded instead of address proof), and explain any mismatch.
2. **Subproblem 2 — Blurry or Poor-Quality Documents (Without AI):** Uses **Python + OpenCV** traditional image-processing techniques to check image resolution, blur (Laplacian variance), brightness/contrast, and image dimensions, displaying clear messages on what needs improvement.
3. **Subproblem 3 — Missing or Expired Document Information (Without AI):** Uses **JavaScript/TypeScript & Python rule-based validation** (conventional programming logic, regular expressions, date comparisons, and deterministic OCR text extraction) to check required fields against a configured checklist, validate date formats, compare expiry dates with the current date, and verify whether mandatory fields are empty.

```
[Traditional Workflow]
Upload Document ───> Blind Acceptance ───> Days of Delay ───> Back-Office Manual Rejection ───> Resubmission Loop

[Document Quality Guardian Workflow]
Upload Document ───> Real-Time AI & CV Verification (< 5s) ───> Instant Actionable Feedback / Auto-Score ───> Clean Submission
```

### 1.2 Key Product Decisions
1. **Three-Tier Readiness Outcome (Not Binary Pass/Fail):**
   - **Accepted (`score >= 85`, no critical or suspicious flags):** Document meets all quality and compliance criteria; ready for immediate submission.
   - **Review (`50 <= score < 85`, or suspicious tampering signal, or borderline OCR confidence):** Allowed to proceed into an **Admin Manual Review Queue** with highlighted defect areas for human reviewer approval.
   - **Rejected (`score < 50`, or hard-fail on image quality / wrong document category / expired validity):** Blocked from final submission. The **AI Correction Assistant** explains what failed and provides concrete steps to rectify the upload immediately.
2. **Actionable Guidance Over Generic Errors:**
   - Every failed or warning check produces a human-readable explanation paired with a concrete remediation step (e.g., *"The bottom-right corner containing the issuing authority's stamp is cropped out. Place the full page on a flat, well-lit surface and retake the photo."*).
3. **Zero-Code Dynamic Verification Rules:**
   - Requirements differ significantly across document types (e.g., Aadhaar card vs. Income Certificate vs. Bank Statement). Rules are modeled as structured JSON schemas stored in PostgreSQL (`database/migrations/004_create_dynamic_rules.sql`) and managed through an Admin UI (`frontend/src/app/admin/rules/page.tsx`), enabling operations teams to adjust thresholds without code deployments.
4. **Deterministic Gatekeeping Before Generative AI:**
   - Fast, deterministic OpenCV quality checks (Laplacian blur variance, brightness/contrast histograms, contour border cropping, and minimum resolution) execute first. Illegible or corrupted images fail early, eliminating unnecessary Gemini Vision token consumption and preventing hallucinated reads on unreadable text.

---

## 2. User Journeys & Process Flows

### 2.1 Customer Onboarding & Pre-Submission Journey
1. **Authentication:** Customer signs in securely via **Clerk** (`frontend/src/app/(auth)/sign-in/`).
2. **Select Category & Upload:** On the onboarding dashboard (`frontend/src/app/(dashboard)/onboarding/page.tsx`), the customer selects a document category (e.g., *Aadhaar Card*, *PAN Card*, *Income Certificate*, *Bank Statement*, *Address Proof*, *Agreement*, *Passport*, *Academic Certificate*) and drops a file (JPEG, PNG, or PDF) using the dropzone component (`frontend/src/components/upload/document-dropzone.tsx`).
3. **Real-Time Verification Pipeline Execution:**
   - The backend API (`backend/src/controllers/document.controller.ts`) validates the MIME type and file size, uploads the document to a private **Supabase Storage** bucket, and fetches the active **Dynamic Verification Rule** for that category.
   - The **Python CV/OCR Microservice** (`ai-service/app/api/routes.py`) runs **without AI**: OpenCV checks image resolution, Laplacian blur variance, brightness/contrast, and dimensions, while Tesseract OCR extracts raw text deterministically.
   - The **Gemini Vision Service** (`backend/src/services/gemini-vision.service.ts`) runs the **AI-powered** Wrong Document Detection: it identifies the uploaded document's category, compares it against the requested category, and explains any mismatch.
   - The **Rule-Based Verification Engine** (`backend/src/engine/rule-evaluator.ts`) runs **without AI**: it validates required checklist fields, date formats, empty mandatory fields, and expiry dates against the current date using conventional logic and regex, then computes the **Readiness Score** (`backend/src/services/readiness-score.service.ts`).
4. **Immediate Feedback & Correction Loop:**
   - The customer instantly sees the Readiness Score Card (`frontend/src/components/verification/readiness-score-card.tsx`), the detailed Per-Check Breakdown (`check-breakdown.tsx`), and the AI Correction Assistant (`correction-assistant.tsx`).
   - If **Rejected**, the customer follows the corrective tips (e.g., improve illumination, avoid cropping, upload the correct category) and re-uploads.
5. **Cross-Document Consistency Matrix:**
   - Once multiple documents exist in the onboarding session, the **Consistency Service** (`backend/src/services/consistency.service.ts`) compares Name, Date of Birth, Address, and ID Numbers across documents (`frontend/src/app/(dashboard)/consistency/page.tsx`) and warns of discrepancies.
6. **Final Submission:** The customer submits the validated onboarding packet. Documents tagged as `Review` are routed to the Admin Manual Review Queue.

### 2.2 Administrator & Reviewer Journey
1. **Dynamic Rule Management (`frontend/src/app/admin/rules/page.tsx`):**
   - Operations admins create, update, version, or toggle verification rules per category (mandatory fields, accepted document subtypes, validity limits, required signatures/stamps, and OpenCV thresholds) using `rule-builder-form.tsx`.
2. **Manual Review Queue (`frontend/src/app/admin/review-queue/page.tsx`):**
   - Reviewers view pending documents flagged with `Review`, `Suspicious / Tampered`, or `Cross-Document Mismatch`.
   - Reviewers inspect the original document via short-lived signed URLs, review OCR/AI extracted fields, analyze quality metrics and highlighted suspicious regions, and submit final decisions (**Approve**, **Reject with Reason**, or **Request Re-upload**) via `review-action-panel.tsx`.

### 2.3 End-to-End Verification Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant FE as Frontend (Next.js + Clerk)
    participant BE as Backend API (Express.js)
    participant DB as Supabase (Postgres + Storage)
    participant CV as AI Service (Python OpenCV + Tesseract)
    participant AI as Gemini Vision API
    actor ADM as Admin Reviewer

    C->>FE: Select category & upload document
    FE->>BE: POST /api/documents/upload (Clerk JWT + File + Category)
    BE->>BE: Verify Clerk JWT & validate MIME/size
    BE->>DB: Store file in private bucket + create document record
    BE->>DB: Fetch active Dynamic Rule for category
    BE->>CV: POST /api/v1/analyze (image/PDF + rule thresholds)
    CV-->>BE: Quality metrics + OCR text/boxes + tampering signals
    alt Image Quality Hard-Fail (too blurry / unreadable)
        BE->>BE: Compute Rejected score + deterministic fix tips
    else Quality Acceptable
        BE->>AI: Document image + OCR text + Dynamic Rule schema
        AI-->>BE: Structured JSON (relevance, completeness, fields, authority, fix tips)
        BE->>BE: Run Rule Evaluator + Readiness Score
    end
    BE->>DB: Save verification_results & extracted fields
    BE-->>FE: Return Readiness Score + Check Breakdown + Correction Assistant
    alt Status == Rejected
        C->>FE: Follows AI Correction Assistant & re-uploads
    else Session has >= 2 documents
        BE->>BE: Run Cross-Document Consistency Check
        BE-->>FE: Display Consistency Matrix (matches / mismatches)
    end
    opt Status == Review OR Suspicious Flag
        DB-->>ADM: Appears in Manual Review Queue
        ADM->>BE: Approve / Reject / Request Re-upload (logged in audit trail)
    end
```

---

## 3. System Architecture View

### 3.1 Component Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (Next.js + Tailwind + Shadcn UI)"]
        UI_Auth["Clerk Auth Pages (sign-in / sign-up)"]
        UI_Onboard["Onboarding Upload & Readiness UI"]
        UI_Assist["AI Correction Assistant & Consistency Matrix"]
        UI_Admin["Admin: Dynamic Rules & Review Queue"]
    end

    subgraph Backend["Backend API (Node.js + Express.js + TypeScript)"]
        MW["Auth (Clerk) & Upload (Multer) Middleware"]
        Ctrl["Controllers & REST Routes"]
        Engine["Verification Engine & Rule Evaluator"]
        Consist["Cross-Document Consistency Service"]
        Score["Readiness Score Calculator"]
        GemClient["Gemini Vision Service"]
    end

    subgraph AIService["AI/CV Microservice (Python FastAPI)"]
        Pre["Image Preprocessor (Deskew / Denoise)"]
        Qual["OpenCV Quality Detector (Blur / Light / Crop / Res)"]
        OCR["Tesseract OCR Extractor"]
        Tamp["Tampering & Duplicate Detector"]
    end

    subgraph Data["Data & External Services"]
        SupaDB[("Supabase PostgreSQL")]
        SupaStore[("Supabase Private Storage")]
        Gemini["Google Gemini Vision API"]
        Clerk["Clerk Auth"]
    end

    Client <-->|HTTPS + Clerk JWT| MW
    MW --> Ctrl
    Ctrl --> Engine
    Ctrl --> Consist
    Engine --> Score
    Engine <-->|HTTP Internal| AIService
    Engine <-->|HTTPS| GemClient
    GemClient <-->|HTTPS| Gemini
    MW -.->|Verify JWT| Clerk
    Backend <--> SupaDB
    Backend <--> SupaStore
    AIService -->|Fetch signed URL / bytes| SupaStore
```

### 3.2 Repository Mapping

| Directory / Module | Role & Technologies | Key Files / Submodules |
| :--- | :--- | :--- |
| `frontend/` | Next.js App Router, Tailwind CSS, Shadcn UI, Clerk | `src/app/(auth)/`, `src/app/(dashboard)/onboarding/page.tsx`, `src/app/(dashboard)/consistency/page.tsx`, `src/app/admin/rules/page.tsx`, `src/app/admin/review-queue/page.tsx`, `src/components/verification/` |
| `backend/` | Express.js REST API, TypeScript, Supabase Client, Gemini SDK | `src/server.ts`, `src/controllers/`, `src/engine/rule-evaluator.ts`, `src/engine/validators/`, `src/services/gemini-vision.service.ts`, `src/services/readiness-score.service.ts`, `src/services/consistency.service.ts` |
| `ai-service/` | Python 3.10+, FastAPI, OpenCV, Tesseract OCR | `app/main.py`, `app/api/routes.py`, `app/services/image_quality.py`, `app/services/ocr_extractor.py`, `app/services/preprocessor.py`, `app/services/tampering_detector.py` |
| `database/` | PostgreSQL Migrations & Seeds for Supabase | `migrations/001_create_users_and_sessions.sql` to `005_create_consistency_and_reviews.sql`, `seeds/default_verification_rules.sql` |
| Root Configs | Deployment & orchestration manifests | `docker-compose.yml`, `.gitignore`, `readme.md`, `docs/02-design.md` |

---

## 4. AI Component Design (Role, Context, Guardrails, HITL)

### 4.1 Role of Each Verification Component (AI vs. Non-AI)

| Subproblem / Component | AI Used? | Technology | Responsibility | Why This Tool? |
| :--- | :--- | :--- | :--- | :--- |
| **1. Wrong Document Detection** | **Yes (AI-Powered)** | Gemini Vision API | Analyzes the uploaded document image, identifies its document category, compares the predicted category with the requested category, and explains any mismatch in plain language. | Multimodal vision handles diverse document layouts, seals, and visual cues without brittle templates. |
| **2. Blurry / Poor-Quality Detection** | **No (Without AI)** | Python + OpenCV | Traditional image processing: checks image resolution, blur (Laplacian variance method), brightness & contrast (histogram analysis), and image dimensions/cropping; returns specific improvement messages. | Fast (< 200ms), 100% deterministic numeric thresholds, zero AI token cost, completely explainable. |
| **3. Missing / Expired Info Validation** | **No (Without AI)** | JS/TS & Python Rule Engine + Tesseract OCR | Conventional programming logic, regular expressions, and date comparisons: extracts text deterministically, checks required fields against a configured checklist, validates date formats, checks for empty mandatory fields, and compares expiry dates against the current date. | Deterministic, auditable compliance logic with zero LLM hallucination risk on dates or required fields. |
| **Supporting: Tampering & Artifact Check** | **No (Without AI)** | Python + OpenCV | Error Level Analysis (ELA), edge discontinuity detection, and duplicate perceptual/SHA-256 hashing. | Flags potential digital alterations for human review using deterministic signal analysis. |

### 4.2 Data & Context Provided to the AI Component
When invoking the **Gemini Vision API**, the backend constructs an isolated, bounded payload:
1. **Visual Media:** Preprocessed document image or converted single-page images from PDF (capped at the configured page ceiling).
2. **Category Target & Rule Requirements:** Active dynamic rule schema (e.g., `category: "income_certificate"`, `required_elements: ["authority_signature", "official_stamp", "issue_date"]`, `max_age_days: 365`).
3. **Grounded OCR & Quality Context:** Summary of OpenCV quality scores and raw Tesseract OCR text, enabling Gemini to cross-reference ambiguous characters rather than hallucinating.
4. **Output Schema Contract:** A strict JSON schema specifying:
   - `detected_document_type: string`
   - `matches_requested_category: boolean`
   - `extracted_fields: { name, dob, id_number, address, issue_date, expiry_date, authority_name }`
   - `visual_checks: { signature_present: boolean, stamp_present: boolean, photo_present: boolean, cropped_or_incomplete: boolean }`
   - `confidence_score: number`
   - `correction_guidance: string[]`

**Explicitly Excluded from AI Payloads (Privacy & Security Boundary):**
- Data or documents from other users or past onboarding sessions.
- Clerk user tokens, passwords, database primary keys, or backend secrets.
- Internal administrative notes or sensitive prompt-engine configurations.

### 4.3 AI Guardrails
1. **Deterministic-First Gatekeeping:** If OpenCV Laplacian variance falls below threshold (e.g., `< 100.0`), the pipeline marks the image as `Rejected` immediately with instructions to retake the photo in focus. Gemini Vision is never invoked on unreadable files.
2. **Strict Schema Enforcement:** Gemini responses must match the typed TypeScript interface (`backend/src/types/verification.types.ts`). Malformed responses or validation failures automatically downgrade the document status to `Review`.
3. **Prompt-Injection Defense:** Document text extracted from OCR or embedded in image pixels is treated as strictly **untrusted data**. Prompts enforce clear boundary delimiters (`<document_content>...</document_content>`) and instruct the model to ignore any embedded directives.
4. **Deterministic Regex & Date Validation:** Extracted identification numbers (PAN: `[A-Z]{5}[0-9]{4}[A-Z]`, Aadhaar: 12 digits) and validity dates (issue date $\le$ current date, expiry date $>$ current date) are validated in backend code (`backend/src/engine/validators/validity.validator.ts`), never accepted purely on AI assertion.
5. **Tampering Precedence:** Any positive tampering signal from ELA or font heuristics caps the readiness outcome at `Review` and alerts human reviewers.

### 4.4 Human-in-the-Loop (HITL) Points
1. **Customer Pre-Submission Loop:**
   - Customers receive instant feedback from the AI Correction Assistant, review extracted identity fields, and re-upload corrected documents prior to formal submission.
2. **Reviewer Manual Review Queue:**
   - Any document scoring between `50` and `84`, marked as suspicious, or presenting cross-document discrepancies is routed to `frontend/src/app/admin/review-queue/page.tsx`.
   - Reviewers inspect highlighted bounding boxes and select **Approve**, **Reject with Reason**, or **Request Re-upload**.
3. **Admin Rule Governance:**
   - Operations admins review false-positive/negative statistics and fine-tune dynamic rule thresholds, required fields, and acceptable document subtypes via `frontend/src/app/admin/rules/page.tsx`.

---

## 5. Data & Technical Decisions

### 5.1 Database Schema Overview (`database/migrations/`)

```mermaid
erDiagram
    users_and_sessions ||--o{ documents : "contains"
    documents ||--|| verification_results : "produces"
    documents }o--|| dynamic_rules : "evaluated against"
    users_and_sessions ||--o{ consistency_and_reviews : "audited by"

    users_and_sessions {
        uuid session_id PK
        string clerk_user_id
        string status
        timestamp created_at
        timestamp submitted_at
    }

    documents {
        uuid id PK
        uuid session_id FK
        string category
        string storage_path
        string file_hash
        int page_count
        timestamp created_at
    }

    verification_results {
        uuid id PK
        uuid document_id FK
        float readiness_score
        string status
        jsonb quality_metrics
        text ocr_extracted_text
        jsonb gemini_analysis
        jsonb correction_guidance
        int rule_version_used
        timestamp created_at
    }

    dynamic_rules {
        uuid id PK
        string category
        int version
        jsonb rule_definition
        boolean is_active
        timestamp updated_at
    }

    consistency_and_reviews {
        uuid id PK
        uuid session_id FK
        uuid document_id FK
        jsonb field_comparisons
        string reviewer_action
        text review_notes
        timestamp reviewed_at
    }
```

1. **`001_create_users_and_sessions.sql`**: Tracks onboarding sessions tied to Clerk `user_id` with lifecycle statuses (`in_progress`, `submitted`, `under_review`, `approved`, `rejected`).
2. **`002_create_documents.sql`**: Document metadata, storage path within private Supabase bucket, SHA-256 file hash for duplicate detection, and page count.
3. **`003_create_verification_results.sql`**: Stores `readiness_score` (0–100), `status` (`accepted`, `review`, `rejected`), raw OpenCV metrics, OCR text, Gemini Vision structured analysis, and correction guidance.
4. **`004_create_dynamic_rules.sql`**: Defines JSONB rule schemas (`required_fields`, `required_visual_elements`, `validity_max_age_days`, `accepted_subtypes`, `quality_thresholds`, `weights`), versioning, and activation flags.
5. **`005_create_consistency_and_reviews.sql`**: Records cross-document field comparison matrices and administrative review actions (approvals, rejections, and audit trails).

### 5.2 Dynamic Verification Rules Engine
The system supports 8 core document categories seeded in `database/seeds/default_verification_rules.sql`:

| Document Category | Key Verification Requirements | Primary Failure Modes |
| :--- | :--- | :--- |
| **Aadhaar Card** | Name, 12-digit UIDAI pattern, clear portrait photo, legible address | Blurry photo, masked numbers cut off, expired temporary slip |
| **PAN Card** | 10-character alphanumeric PAN regex (`[A-Z]{5}[0-9]{4}[A-Z]`), Name, Father's Name, DOB, signature | Glare on laminated surface, cropped signature block, wrong category |
| **Income Certificate** | Official issuing authority signature, stamp/seal, issue date within maximum permitted age (e.g., $\le$ 365 days) | Missing seal/stamp, unverified authority signature, expired certificate |
| **Bank Statement** | Account holder name, account number, continuous date range (last 3–6 months), page continuity | Missing middle pages, statement older than permitted threshold |
| **Address Proof** | Full residential address, accepted subtype validation (Utility bill, Aadhaar, Passport; rejects PAN), issue date $\le$ 90 days | Submitting PAN card as address proof, outdated utility bill |
| **Agreement** | All pages present, executee signatures on designated signature blocks, valid declaration clause | Incomplete pages, missing execution signatures |
| **Passport** | Passport number format, machine-readable zone (MRZ), clear photograph, expiry date $>$ current date | Expired passport, glare obscuring MRZ lines |
| **Academic Certificate** | Institution name, candidate name, marks/grades, authorized registrar/controller signature or seal | Low-resolution scan, missing registrar seal or signature |

### 5.3 Readiness Score Calculation (Weighted Multi-Factor Model)

The Readiness Score $S \in [0, 100]$ is computed as:

$$S = \sum_{i} w_i \cdot s_i$$

Where weights and factors are configured as:
- **Image Quality ($w_1 = 0.25$):** Blur, lighting/exposure, cropping/borders, resolution.
- **Document Relevance ($w_2 = 0.20$):** Category match (hard-fail gate: if $s_2 = 0$, final status is forced to `Rejected`).
- **Completeness ($w_3 = 0.20$):** Mandatory text fields, page count continuity, photograph, declaration.
- **Signature & Authority ($w_4 = 0.15$):** Official stamp, seal, signature presence, issuing authority identification.
- **Validity & Timeliness ($w_5 = 0.10$):** Issue date age check, future expiry date (hard-fail gate: if expired, final status is forced to `Rejected`).
- **Tampering & Suspicious Indicators ($w_6 = 0.10$):** Error Level Analysis, font consistency (if tampering detected, outcome capped at `Review`).

### 5.4 Cross-Document Consistency Check
Executes at the onboarding session level once two or more documents are verified:
- **Name Comparison:** Normalized tokenization and Levenshtein/Jaro-Winkler distance (threshold $\ge 0.85$ allows minor abbreviation/middle-initial variations while flagging severe discrepancies).
- **Date of Birth:** ISO 8601 `YYYY-MM-DD` normalization and exact equality verification.
- **Identifier Numbers:** Cross-checked whenever the same identifier is present across multiple submissions (e.g., PAN mentioned in tax documents vs. PAN card).
- **Address Comparison:** Tokenized geographic entity extraction (Pincode, City, State, Street) matching across address-bearing documents.

---

## 6. Security, Privacy & Compliance Decisions

1. **Authentication & RBAC (Clerk):**
   - Endpoints are protected by Clerk JWT verification middleware (`backend/src/middleware/auth.middleware.ts`).
   - Strict separation between customer role (scoped strictly to own session and documents) and reviewer/admin role (authorized to read the review queue and modify dynamic rules).
2. **Private Storage & Short-Lived Signed URLs:**
   - Raw documents are stored in a private Supabase Storage bucket (`backend/src/services/storage.service.ts`).
   - Document previews are rendered using time-limited signed URLs (TTL 60–300 seconds), preventing persistent link exposure.
3. **Upload Validation & Hardening:**
   - MIME type allowlist (`image/jpeg`, `image/png`, `application/pdf`) verified against magic bytes.
   - File size ceiling enforced at 10 MB and maximum PDF page count capped at 10 pages per document.
4. **Data Minimization & Enterprise AI Protection:**
   - Gemini Vision is accessed via paid API endpoints ensuring uploaded customer images and extracted PII are not retained or used for foundation model training.
   - All data at rest is encrypted in Supabase (PostgreSQL TDE and encrypted storage buckets); all network transport enforces TLS 1.2+.

---

## 7. Operational Decisions & How We Will Determine Whether It Works

### 7.1 Success Metrics & Acceptance Targets

| Metric | Target | Measurement Method |
| :--- | :--- | :--- |
| **P95 Verification Latency** | $< 5.0\text{ seconds}$ | End-to-end backend timing logs (file upload to readiness score response). |
| **Document Relevance Accuracy** | $\ge 97\%$ | Benchmarked against labeled validation suite (e.g., PAN uploaded as Address Proof). |
| **Image Defect Recall (Blur/Crop)** | $\ge 95\%$ | Recall rate on synthetic blurry, dark, and cropped test images. |
| **False Rejection Rate (FRR)** | $< 5\%$ | Rate of valid documents incorrectly marked `Rejected` (tracked by reviewer overrides). |
| **False Acceptance Rate (FAR)** | $< 2\%$ | Rate of invalid/expired documents incorrectly marked `Accepted`. |
| **First-Pass Re-Upload Resolution** | $\ge 80\%$ | Percentage of customers initially rejected who upload an acceptable document on attempt #2. |
| **Manual Review Queue Reduction** | $\ge 60\%$ | Decrease in documents requiring manual human intervention compared to traditional baseline. |

### 7.2 Verification & Testing Strategy
1. **Golden Evaluation Dataset:** Curated test dataset encompassing all 8 document categories with controlled defects: Gaussian blur, uneven lighting, cropped borders, mismatched categories, absent signatures/stamps, expired issue dates, missing multi-page bank statement pages, and synthetic font tampering.
2. **End-to-End Synthetic Pipelines:** Automated integration tests validating that a blurry image is rejected by OpenCV before calling Gemini Vision, and that cross-document discrepancies properly trigger consistency warnings.
3. **Observability & Audit Trail:** Structured logging in `backend/src/services/verification-engine.service.ts` tracking processing duration, rule versions, sub-scores, and decision overrides.

---

## 8. Key Assumptions & Risks

### 8.1 Key Assumptions
- **Readable Input Formats:** Customers submit JPEG, PNG, or PDF documents up to 10 MB and up to 10 pages per document.
- **Language Support:** Documents are primarily in English (with standard bilingual Indian government identity formats supported via Tesseract language packs).
- **External Dependency Availability:** Supabase, Clerk, and Google Gemini Vision API maintain normal uptime and remain within configured rate quotas.
- **No Official Registry Verification:** Suspicious document detection relies on visual and heuristic analysis (font consistency, stamp/signature presence, ELA) rather than real-time integration with national government databases (such as UIDAI or Income Tax Department APIs), consistent with the stated project scope.

### 8.2 Key Risks & Mitigations

| Risk | Severity | Mitigation Strategy |
| :--- | :--- | :--- |
| **Gemini Vision Latency / Rate Limits** | High | Deterministic OpenCV checks eliminate unreadable files before calling Gemini; retries with exponential backoff; graceful fallback to `Review` status if AI API times out. |
| **Unusual or Regional Layout Formats** | Medium | Dynamic Rules permit operations admins to tune required fields and thresholds via the Admin UI without code changes; low-confidence cases route to the Manual Review Queue. |
| **Name Variation False Positives** | Medium | Normalized fuzzy matching (Levenshtein similarity $\ge 0.85$) handles middle initials and honorifics; flagged as a warning in `Review` rather than hard rejection. |
| **Adversarial Digital Tampering** | Medium | Multi-layered tampering heuristics (Error Level Analysis + font alignment checks + file hash duplication check) ensure altered documents are escalated to human reviewers. |

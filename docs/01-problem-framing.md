# Stage 1: Discover and Frame — Customer Onboarding

> **Challenge:** Hackathon Challenge | Customer Onboarding | Student Brief  
> **Team Name:** Three.js  
> **Team Members:** Aanshikesh Rawat, Harsh Vardhan, Isha Khandelwal  
> **Document Path:** `/docs/01-problem-framing.md`  
> **Selected Problem:** Problem Statement 1: Document Quality Guardian – AI-Powered Document Verification System  

---

## 1. Domain Exploration & Candidate Problem Shortlist

In modern digital customer onboarding (banking, fintech, telecom, insurance, and enterprise SaaS), the onboarding funnel is the primary gatekeeper for customer acquisition and regulatory compliance. However, onboarding drop-offs frequently exceed 40–60%, driven by operational bottlenecks, compliance friction, and opaque feedback loops. 

During our initial 90-minute discovery phase, our team explored three distinct candidate problem areas across the customer onboarding lifecycle:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                              CUSTOMER ONBOARDING LIFECYCLE                                  │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
          │                                 │                                │
          ▼                                 ▼                                ▼
┌──────────────────┐             ┌──────────────────┐             ┌──────────────────┐
│  Candidate #1    │             │   Candidate #2   │             │   Candidate #3   │
│ Document Quality │             │   OnboardLens    │             │ Silent Drop-Off  │
│ Guardian (CV/AI) │             │ (Conversational) │             │    Detector      │
│  [SELECTED]      │             │     [PARKED]     │             │     [PARKED]     │
└──────────────────┘             └──────────────────┘             └──────────────────┘
```

---

### Candidate Problem 1 (Selected): Pre-Submission Document Defect & Verification Failure
- **Description:** Customers upload documents that are blurry, cropped, irrelevant to the requested category, missing required signatures or official stamps, expired, or internally inconsistent across pages. These defects are only discovered days later during back-office review, resulting in asynchronous rejection notices, customer frustration, and high abandonment.
- **Who Experiences It:**
  - **End Customers:** Experience multi-day onboarding delays, repeated re-upload loops, and opaque rejection emails with no actionable guidance on how to fix issues.
  - **Back-Office Operations & Compliance Teams:** Swamped with manual verification overhead, reviewing unreadable scans and managing ticket backlogs.
- **Why It Matters:**
  - Document verification is the single largest source of customer onboarding delays. Industry data indicates over 65% of onboarding drop-offs stem from document-related rework.
  - Rework costs organizations substantial manual handling expenses per rejected application and delays time-to-revenue.
- **Supporting Evidence & Observations:**
  - Standard onboarding workflows operate on a blind-acceptance model ("upload and wait"), providing zero validation at upload time.
  - Manual review queues take 24–72 hours per review cycle, compounding turnaround time when documents require multiple re-uploads.
  - Common failure modes are recurring and visually identifiable: low contrast/glare on laminated cards (e.g., PAN), cropped issuing seals (e.g., Income Certificates), missing middle pages (e.g., Bank Statements), and name variations across documents.
- **Assumptions & Unknowns:**
  - *Assumption:* Fast deterministic image processing (OpenCV) combined with modern multimodal LLMs (Gemini Vision) can evaluate document quality and validity in under 5 seconds.
  - *Unknown:* Real-world variations in regional Indian document layouts, bilingual text, and degradation from low-end mobile cameras.

---

### Candidate Problem 2 (Parked): OnboardLens – AI-Powered Conversational Customer Onboarding
- **Tagline:** *Know Before You Apply. Speak Instead of Filling Forms.*
- **Description:** Traditional customer onboarding systems require customers to start applications without knowing the required documents, discover eligibility issues only after completing lengthy forms, repeatedly enter the same information, and navigate complicated forms. Language barriers and limited digital literacy (especially for elderly users) lead to incomplete applications, rejection, unnecessary delays, and abandonment.
- **Proposed Solution:** An AI-powered conversational onboarding platform (combining OnboardLens and OnboardVoice) that understands customer requirements, checks preliminary eligibility, generates personalized document checklists, and allows customers to complete onboarding by speaking or typing in their preferred language (e.g., Hindi, English, or other supported regional languages).
- **Who Experiences It:**
  - **End Customers (including elderly users and customers with limited digital literacy or language barriers):** Struggle with complicated forms, unclear requirements, and repetitive data entry.
  - **Onboarding & Support Teams:** Handle incomplete applications, rejections, and queries that could be resolved upfront through guided pre-onboarding assessment.
- **Core Capabilities & Architecture:**
  - Multilingual voice-based onboarding (Whisper API / Web Speech API, Browser Speech Synthesis API), intelligent intent detection, pre-eligibility assessment (JSON + JavaScript rule engine), personalized document checklist, automatic form filling, adaptive questioning engine, customer readiness score, alternative document recommendation, save and resume onboarding, and intelligent human assistance handoff.
  - Integrates with **Document Quality Guardian** (Tesseract OCR / Gemini Vision + OpenCV) on a Next.js / Express.js / Supabase / Clerk stack.
- **Why We Parked It:**
  - OnboardLens explicitly relies on **Document Quality Guardian** as its underlying document analysis and verification layer. Solving document quality, relevance, completeness, and consistency first provides the foundational verification engine that conversational onboarding depends on.

---

### Candidate Problem 3 (Parked): Silent Drop-Off Detector – AI-Powered Customer Journey Intelligence
- **Tagline:** *Understand Why Customers Leave Before You Lose Them.*
- **Description:** Customers frequently start onboarding applications but abandon them before completion due to lengthy and complicated forms, missing or unavailable documents, confusing questions, repeated document verification failures, technical errors or slow-loading pages, language barriers, unexpected eligibility requirements, and lack of assistance at critical stages. Traditional analytics show *where* customers leave, but not *why* they leave or how to prevent it.
- **Proposed Solution:** An AI-powered customer journey intelligence system that monitors onboarding interactions in real time, detects customer difficulties, identifies likely abandonment reasons, assesses drop-off risk (Low / Medium / High), offers proactive AI assistance, and recommends actionable improvements to organizations.
- **Who Experiences It:**
  - **End Customers:** Abandon applications when encountering repeated document verification failures, confusing instructions, technical errors, or lack of timely assistance.
  - **Organisations & Product/Operations Teams:** Lack visibility into the root causes of abandonment, high-risk onboarding stages, and document-related friction.
- **Core Capabilities & Architecture:**
  - Real-time customer journey tracking (custom JavaScript event tracker), AI-powered abandonment reason detection (Gemini API), predictive drop-off detection, proactive AI assistance, document-related friction detection, customer journey heatmap, intelligent micro-feedback, AI-generated business recommendations, intelligent application recovery (Inngest + Resend), technical failure detection, and an Employee Intelligence Dashboard (Recharts, Supabase Realtime / Socket.IO).
  - Built on Next.js, Express.js, Supabase/PostgreSQL, and Clerk/Supabase Auth.
- **Why We Parked It:**
  - Repeated document verification failures and unavailable documents are major drivers of onboarding friction. Addressing pre-submission document verification first directly reduces a primary root cause of silent drop-offs before adding journey-wide behavioral telemetry and recovery analytics.

---

## 2. Selected Problem: Document Quality Guardian

### 2.1 Problem Statement & 3-Subproblem Breakdown
> **Problem Statement 1: Document Quality Guardian – AI-Powered Document Verification System**
>
> During customer onboarding, customers frequently submit documents that are blurry, cropped, irrelevant to the requested category, missing required fields, or expired. Traditional systems accept these files blindly and reject them days later during manual back-office review.
>
> **Document Quality Guardian** shifts verification left into the pre-submission phase by solving **three core subproblems**—**one with AI** and **two without AI**:

| Subproblem | Approach | Problem | Solution & Technology |
| :--- | :--- | :--- | :--- |
| **1. Wrong Document Detection** | **AI-Powered** | Customers upload the wrong document in a requested category (e.g., uploading a PAN card instead of an address proof). | **Gemini Vision API** analyzes the uploaded document, identifies its actual document category, compares the predicted category against the requested category, and explains any mismatch. |
| **2. Blurry or Poor-Quality Documents** | **Without AI** | Customers upload blurry, dark, cropped, or low-resolution documents that cannot be properly reviewed. | **Python + OpenCV** uses traditional image-processing techniques to check image resolution, blur (Laplacian variance method), brightness/contrast, and image dimensions, displaying a clear message explaining what needs improvement. |
| **3. Missing or Expired Document Information** | **Without AI** | Customers submit documents with missing mandatory information or expired validity dates. | **JavaScript/TypeScript & Python rule-based validation** (with conventional logic, regular expressions, date comparisons, and deterministic OCR) checks required fields against a configured checklist, validates date formats, compares expiry dates against the current date, and checks for empty mandatory fields. |

### 2.2 Why Team Three.js Selected This Problem
1. **Highest Leverage in the Onboarding Funnel:** Pre-submission document gating eliminates the root cause of onboarding delays at the point of ingestion rather than treating symptoms downstream.
2. **Right-Sized AI vs. Deterministic Engineering:** Uses **AI (Gemini Vision API)** only where multimodal semantic understanding is truly required (identifying document categories across diverse layouts), while keeping image quality checks (**Python + OpenCV**) and field/date validation (**rule-based logic & regex**) **100% deterministic without AI**.
3. **Measurable Business ROI:** Directly reduces manual back-office review volume by $\ge 60\%$ while shrinking customer resubmission cycles from days to seconds.
4. **Zero-Code Operational Agility:** Operations teams gain the ability to adjust dynamic verification rules (thresholds, required fields, accepted document subtypes) per document category without requiring backend code deployments.

### 2.3 Who Is Affected?

```
┌───────────────────────────────────────┐         ┌───────────────────────────────────────┐
│              END CUSTOMER             │         │       OPERATIONS & REVIEW TEAMS       │
├───────────────────────────────────────┤         ├───────────────────────────────────────┤
│ • Instant validation (< 5s)           │         │ • Clean, pre-screened submission pool │
│ • Specific remediation instructions   │         │ • Filtered manual review queue        │
│ • No multi-day rejection surprises    │         │ • Zero-code dynamic rule adjustment   │
│ • Higher onboarding completion rate   │         │ • Full audit trail and reduced fatigue│
└───────────────────────────────────────┘         └───────────────────────────────────────┘
```

### 2.4 What Outcome Would Indicate Improvement?

| Success Indicator | Baseline (Traditional) | Target (Document Quality Guardian) |
| :--- | :--- | :--- |
| **Verification Feedback Latency** | 24–72 hours (manual back-office) | **< 5.0 seconds** (real-time pre-submission) |
| **Manual Review Volume** | 100% of all submitted documents | **$\le$ 40%** (only `Review` tier and edge cases) |
| **First-Pass Resubmission Resolution** | < 45% (vague email rejection) | **$\ge$ 80%** (actionable AI guidance) |
| **Defect Detection Recall** | Variable human accuracy (~80%) | **$\ge$ 95%** for blur, crop, missing stamps |
| **Document Relevance Accuracy** | Manual cross-check | **$\ge$ 97%** automated category enforcement |

### 2.5 What Remains Uncertain?
1. **Degraded Regional Scans:** Performance of OCR and vision models on heavily weathered, laminated, or folded physical documents captured with low-end mobile cameras.
2. **Dynamic Name Matching Nuances:** Establishing the optimal fuzzy-matching balance for Indian name variations (e.g., expanded initials vs. abbreviated middle names) to prevent false-positive consistency alerts.
3. **API Rate Quotas & Latency Spikes:** Sustaining sub-5-second end-to-end turnaround during peak batch onboarding traffic while adhering to Gemini Vision API rate limits.

---

## 3. Review of Parked Candidates & Next Steps

| Candidate Problem | Reason for Parking | Future Roadmap / Next Steps |
| :--- | :--- | :--- |
| **Candidate #2: OnboardLens – AI-Powered Conversational Customer Onboarding** | Relies on **Document Quality Guardian** as its document analysis and verification layer. Building the document verification engine first establishes the foundational check for readability, relevance, completeness, expiry, signatures, and authority details. | Integrate OnboardLens/OnboardVoice (multilingual voice/chat, pre-eligibility rule engine, personalized checklists, and auto-form filling) on top of Document Quality Guardian. |
| **Candidate #3: Silent Drop-Off Detector – AI-Powered Customer Journey Intelligence** | Repeated document verification failures and missing documents are core causes of onboarding abandonment. Solving pre-submission document quality first directly addresses that friction before layering journey-wide tracking and recovery. | Add real-time journey event tracking, drop-off risk assessment, proactive AI assistance, and the Employee Intelligence Dashboard to monitor and recover stalled sessions. |

---

## 4. Stage 1 Sign-Off & Transition to Stage 2

- **Decision:** Problem Statement 1 selected unanimously by Team Three.js.
- **Stage 1 Status:** Complete.
- **Git Milestone Tag:** `stage1-complete`.
- **Handoff:** Architectural specifications, data schemas, and AI pipeline designs are detailed in [`docs/02-design.md`](/docs/02-design.md).

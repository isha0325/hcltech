import { getCategoryLabel, type DocumentCategoryId, type DocumentItem } from "@/types/document";
import type { DashboardStats } from "@/types/api";
import type { AdminReviewItem, VerificationRule } from "@/types/rules";
import type { ConsistencyReport, VerificationResult } from "@/types/verification";

/**
 * Isolated development-only mock store used ONLY when NEXT_PUBLIC_MOCK_MODE=true.
 * Never used in production or real API mode.
 */

const nowIso = () => new Date().toISOString();

const initialDocuments: DocumentItem[] = [
  {
    id: "dev-doc-pan-001",
    fileName: "pan_card_front.jpg",
    fileSize: 428_510,
    mimeType: "image/jpeg",
    category: "pan_card",
    categoryLabel: "PAN Card",
    uploadedAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    status: "ACCEPTED",
    readinessScore: 94,
    verificationId: "dev-ver-pan-001",
  },
  {
    id: "dev-doc-addr-002",
    fileName: "electricity_bill_scan.png",
    fileSize: 1_124_000,
    mimeType: "image/png",
    category: "address_proof",
    categoryLabel: "Address Proof",
    uploadedAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    status: "REVIEW",
    readinessScore: 72,
    verificationId: "dev-ver-addr-002",
  },
];

const mockVerificationMap = new Map<string, VerificationResult>([
  [
    "dev-doc-pan-001",
    {
      verificationId: "dev-ver-pan-001",
      documentId: "dev-doc-pan-001",
      fileName: "pan_card_front.jpg",
      category: "pan_card",
      status: "ACCEPTED",
      readinessScore: 94,
      verifiedAt: new Date(Date.now() - 1000 * 60 * 41).toISOString(),
      processingTimeMs: 2140,
      checks: {
        documentClassification: {
          status: "PASS",
          requestedCategory: "PAN Card",
          detectedCategory: "PAN Card",
          matches: true,
          confidence: 0.98,
          message: "Gemini Vision confirmed this is a valid Indian PAN Card.",
          explanation: "Layout, Income Tax Department header, and 10-character PAN pattern match PAN Card.",
        },
        imageQuality: {
          status: "PASS",
          blur: "PASS",
          brightness: "PASS",
          contrast: "PASS",
          resolution: "PASS",
          cropping: "PASS",
          metrics: {
            laplacianVariance: 245.6,
            brightnessMean: 138.2,
            contrastStd: 52.4,
            width: 1420,
            height: 920,
          },
          message: "All OpenCV quality thresholds passed.",
          instructions: [],
        },
        informationValidation: {
          status: "PASS",
          extractedFields: {
            "Full Name": "ISHA KHANDELWAL",
            "PAN Number": "ABCDE1234F",
            "Date of Birth": "1999-05-14",
            "Father's Name": "RAJESH KHANDELWAL",
          },
          missingFields: [],
          dateValidation: "PASS",
          expiryStatus: "NOT_APPLICABLE",
          message: "All mandatory PAN Card fields extracted and validated.",
        },
      },
      correctionGuidance: [],
    },
  ],
  [
    "dev-doc-addr-002",
    {
      verificationId: "dev-ver-addr-002",
      documentId: "dev-doc-addr-002",
      fileName: "electricity_bill_scan.png",
      category: "address_proof",
      status: "REVIEW",
      readinessScore: 72,
      verifiedAt: new Date(Date.now() - 1000 * 60 * 17).toISOString(),
      processingTimeMs: 2890,
      checks: {
        documentClassification: {
          status: "PASS",
          requestedCategory: "Address Proof",
          detectedCategory: "Address Proof (Utility Bill)",
          matches: true,
          confidence: 0.91,
          message: "Document matches accepted Address Proof category.",
          explanation: "Identified as a utility electricity bill containing residential address.",
        },
        imageQuality: {
          status: "WARNING",
          blur: "PASS",
          brightness: "WARNING",
          contrast: "PASS",
          resolution: "PASS",
          cropping: "PASS",
          metrics: {
            laplacianVariance: 162.1,
            brightnessMean: 68.4,
            contrastStd: 41.0,
            width: 1200,
            height: 1600,
          },
          message: "Image brightness is slightly low.",
          instructions: ["Retake or scan in brighter, even lighting to improve OCR confidence."],
          guidance: {
            whatWentWrong: "Mean brightness (68.4) is below the optimal threshold.",
            whyItMatters: "Low illumination can cause OCR misreads on address lines and issue dates.",
            howToFix: "Place the document under direct, diffused lighting without shadows and re-upload.",
          },
        },
        informationValidation: {
          status: "WARNING",
          extractedFields: {
            "Customer Name": "ISHA KHANDELWAL",
            "Residential Address": "42 MG Road, Bengaluru 560001",
            "Issue Date": null,
          },
          missingFields: ["Issue Date"],
          dateValidation: "WARNING",
          expiryStatus: "UNKNOWN",
          message: "Issue date could not be reliably extracted.",
          guidance: {
            whatWentWrong: "Mandatory field 'Issue Date' was not detected.",
            whyItMatters: "Address proof must be issued within the last 90 days.",
            howToFix: "Ensure the billing date at the top-right corner is clearly visible and uncropped.",
          },
        },
      },
      correctionGuidance: [
        {
          id: "g-brightness",
          checkType: "quality",
          severity: "warning",
          title: "Low Image Brightness",
          whatWentWrong: "The uploaded scan is dimly lit.",
          whyItMatters: "Dim lighting reduces OCR accuracy for dates and address text.",
          howToFix: "Re-scan or photograph the document in a well-lit room without shadows.",
        },
        {
          id: "g-issue-date",
          checkType: "information",
          severity: "warning",
          title: "Missing Issue Date",
          whatWentWrong: "The bill's issue date could not be extracted.",
          whyItMatters: "Address proof documents must be dated within 90 days.",
          howToFix: "Make sure the top section showing the statement/bill date is clearly readable.",
        },
      ],
    },
  ],
]);

let mockDocsStore = [...initialDocuments];

export function buildMockVerification(
  documentId: string,
  fileName: string,
  category: DocumentCategoryId
): VerificationResult {
  const lower = fileName.toLowerCase();
  const label = getCategoryLabel(category);

  if (lower.includes("blur")) {
    return {
      verificationId: `dev-ver-${Date.now()}`,
      documentId,
      fileName,
      category,
      status: "REJECTED",
      readinessScore: 34,
      verifiedAt: nowIso(),
      processingTimeMs: 920,
      checks: {
        documentClassification: {
          status: "WARNING",
          requestedCategory: label,
          detectedCategory: "Unreadable / Low Clarity",
          matches: false,
          message: "Skipped Gemini Vision classification due to OpenCV quality hard-fail.",
        },
        imageQuality: {
          status: "FAIL",
          blur: "FAIL",
          brightness: "PASS",
          contrast: "WARNING",
          resolution: "PASS",
          cropping: "PASS",
          metrics: { laplacianVariance: 38.4, brightnessMean: 124, contrastStd: 28 },
          message: "Severe motion or focus blur detected (Laplacian variance 38.4 < 100).",
          instructions: [
            "Hold the camera steady and tap to focus on the document text.",
            "Avoid capturing the image while moving.",
          ],
          guidance: {
            whatWentWrong: "Document text is too blurry for reliable OCR extraction.",
            whyItMatters: "Blurry uploads fail automated field checks and cause manual rejection.",
            howToFix: "Place the document on a flat surface, focus clearly, and upload a sharp image.",
          },
        },
        informationValidation: {
          status: "FAIL",
          extractedFields: {},
          missingFields: ["All mandatory fields (unreadable)"],
          dateValidation: "FAIL",
          expiryStatus: "UNKNOWN",
          message: "OCR could not extract readable text from the blurry image.",
        },
      },
      correctionGuidance: [
        {
          id: "blur-1",
          checkType: "quality",
          severity: "critical",
          title: "Image Too Blurry",
          whatWentWrong: "OpenCV Laplacian blur score (38.4) is below the minimum threshold (100).",
          whyItMatters: "Text and ID numbers cannot be read accurately.",
          howToFix: "Retake the photo on a flat surface with steady hands and crisp focus.",
        },
      ],
    };
  }

  if (lower.includes("wrong") || (category === "address_proof" && lower.includes("pan"))) {
    return {
      verificationId: `dev-ver-${Date.now()}`,
      documentId,
      fileName,
      category,
      status: "REJECTED",
      readinessScore: 28,
      verifiedAt: nowIso(),
      processingTimeMs: 1850,
      checks: {
        documentClassification: {
          status: "FAIL",
          requestedCategory: label,
          detectedCategory: "PAN Card",
          matches: false,
          confidence: 0.96,
          message: `Category mismatch: uploaded PAN Card under ${label}.`,
          explanation: `Gemini Vision detected a PAN Card, which is not an accepted ${label}.`,
          guidance: {
            whatWentWrong: `You selected '${label}' but uploaded a 'PAN Card'.`,
            whyItMatters: "Submitting the wrong document category causes immediate onboarding rejection.",
            howToFix: `Upload a valid ${label} (such as an Electricity Bill, Aadhaar Card, or Passport).`,
          },
        },
        imageQuality: {
          status: "PASS",
          blur: "PASS",
          brightness: "PASS",
          contrast: "PASS",
          resolution: "PASS",
          cropping: "PASS",
          message: "Image quality is acceptable.",
          instructions: [],
        },
        informationValidation: {
          status: "FAIL",
          extractedFields: { "Detected Document": "PAN Card" },
          missingFields: ["Residential Address"],
          dateValidation: "PASS",
          expiryStatus: "NOT_APPLICABLE",
          message: `Required fields for ${label} were not found.`,
        },
      },
      correctionGuidance: [
        {
          id: "wrong-doc-1",
          checkType: "classification",
          severity: "critical",
          title: "Wrong Document Category Uploaded",
          whatWentWrong: `Uploaded a PAN Card instead of ${label}.`,
          whyItMatters: "PAN Cards do not contain a residential address and are rejected for this step.",
          howToFix: `Select the correct category or upload a valid ${label}.`,
        },
      ],
    };
  }

  if (lower.includes("expired")) {
    return {
      verificationId: `dev-ver-${Date.now()}`,
      documentId,
      fileName,
      category,
      status: "REJECTED",
      readinessScore: 42,
      verifiedAt: nowIso(),
      processingTimeMs: 1940,
      checks: {
        documentClassification: {
          status: "PASS",
          requestedCategory: label,
          detectedCategory: label,
          matches: true,
          confidence: 0.94,
          message: `Document matches ${label}.`,
        },
        imageQuality: {
          status: "PASS",
          blur: "PASS",
          brightness: "PASS",
          contrast: "PASS",
          resolution: "PASS",
          cropping: "PASS",
          message: "Image quality passed.",
          instructions: [],
        },
        informationValidation: {
          status: "FAIL",
          extractedFields: {
            "Full Name": "ISHA KHANDELWAL",
            "Expiry Date": "2023-08-15",
          },
          missingFields: [],
          dateValidation: "FAIL",
          expiryStatus: "EXPIRED",
          expiryDate: "2023-08-15",
          message: "Document expired on 2023-08-15.",
          guidance: {
            whatWentWrong: "The document's expiry date (2023-08-15) is in the past.",
            whyItMatters: "Expired identity or validity documents are not accepted for KYC onboarding.",
            howToFix: "Upload a renewed, currently valid document.",
          },
        },
      },
      correctionGuidance: [
        {
          id: "expired-1",
          checkType: "information",
          severity: "critical",
          title: "Document Expired",
          whatWentWrong: "Extracted expiry date (2023-08-15) has passed.",
          whyItMatters: "Compliance rules require an unexpired document.",
          howToFix: "Upload a currently valid, non-expired document.",
        },
      ],
    };
  }

  return {
    verificationId: `dev-ver-${Date.now()}`,
    documentId,
    fileName,
    category,
    status: "ACCEPTED",
    readinessScore: 92,
    verifiedAt: nowIso(),
    processingTimeMs: 2100,
    checks: {
      documentClassification: {
        status: "PASS",
        requestedCategory: label,
        detectedCategory: label,
        matches: true,
        confidence: 0.97,
        message: `Gemini Vision confirmed this document matches ${label}.`,
      },
      imageQuality: {
        status: "PASS",
        blur: "PASS",
        brightness: "PASS",
        contrast: "PASS",
        resolution: "PASS",
        cropping: "PASS",
        metrics: { laplacianVariance: 218.4, brightnessMean: 134, contrastStd: 49 },
        message: "All OpenCV quality checks passed.",
        instructions: [],
      },
      informationValidation: {
        status: "PASS",
        extractedFields: {
          "Document Category": label,
          "Customer Name": "ISHA KHANDELWAL",
          "Issue Date": "2026-09-10",
        },
        missingFields: [],
        dateValidation: "PASS",
        expiryStatus: "VALID",
        issueDate: "2026-09-10",
        message: "All mandatory fields extracted and date rules satisfied.",
      },
    },
    correctionGuidance: [],
  };
}

export const mockStore = {
  getDocuments(): DocumentItem[] {
    return [...mockDocsStore];
  },
  addDocument(file: File, category: DocumentCategoryId): DocumentItem {
    const doc: DocumentItem = {
      id: `dev-doc-${Date.now()}`,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      category,
      categoryLabel: getCategoryLabel(category),
      uploadedAt: nowIso(),
      status: "UPLOADED",
      readinessScore: null,
    };
    mockDocsStore = [doc, ...mockDocsStore];
    return doc;
  },
  verifyDocument(documentId: string): VerificationResult {
    const doc = mockDocsStore.find((d) => d.id === documentId);
    const result = buildMockVerification(
      documentId,
      doc?.fileName ?? "uploaded_document.jpg",
      doc?.category ?? "pan_card"
    );
    mockVerificationMap.set(documentId, result);
    mockDocsStore = mockDocsStore.map((d) =>
      d.id === documentId
        ? {
          ...d,
          status: result.status,
          readinessScore: result.readinessScore,
          verificationId: result.verificationId,
        }
        : d
    );
    return result;
  },
  getVerification(documentId: string): VerificationResult | undefined {
    return mockVerificationMap.get(documentId);
  },
  getDashboardStats(): DashboardStats {
    const docs = mockDocsStore;
    const acceptedCount = docs.filter((d) => d.status === "ACCEPTED").length;
    const reviewCount = docs.filter((d) => d.status === "REVIEW").length;
    const rejectedCount = docs.filter((d) => d.status === "REJECTED").length;
    const verifiedCount = acceptedCount + reviewCount + rejectedCount;
    const requiredCategoriesCount = 4;
    const completedCategoriesCount = Math.min(acceptedCount, requiredCategoriesCount);

    return {
      totalUploaded: docs.length,
      verifiedCount,
      acceptedCount,
      reviewCount,
      rejectedCount,
      requiresAttentionCount: reviewCount + rejectedCount,
      onboardingProgressPercent: Math.round(
        (completedCategoriesCount / requiredCategoriesCount) * 100
      ),
      requiredCategoriesCount,
      completedCategoriesCount,
      recentActivity: docs.slice(0, 5),
      isPlaceholder: true,
    };
  },
  getConsistencyReport(): ConsistencyReport {
    return {
      sessionId: "dev-session-001",
      overallStatus: "CONSISTENT",
      documentsCompared: mockDocsStore.length,
      lastCheckedAt: nowIso(),
      comparisons: [
        {
          field: "Name",
          status: "MATCH",
          similarityScore: 1,
          values: [
            {
              documentId: "dev-doc-pan-001",
              documentName: "pan_card_front.jpg",
              category: "PAN Card",
              value: "ISHA KHANDELWAL",
            },
            {
              documentId: "dev-doc-addr-002",
              documentName: "electricity_bill_scan.png",
              category: "Address Proof",
              value: "ISHA KHANDELWAL",
            },
          ],
          note: "Exact normalized name match across verified documents.",
        },
        {
          field: "Date of Birth",
          status: "INSUFFICIENT_DATA",
          values: [
            {
              documentId: "dev-doc-pan-001",
              documentName: "pan_card_front.jpg",
              category: "PAN Card",
              value: "1999-05-14",
            },
            {
              documentId: "dev-doc-addr-002",
              documentName: "electricity_bill_scan.png",
              category: "Address Proof",
              value: null,
            },
          ],
          note: "Date of birth is only present on PAN Card; utility bill does not list DOB.",
        },
        {
          field: "Address",
          status: "INSUFFICIENT_DATA",
          values: [
            {
              documentId: "dev-doc-pan-001",
              documentName: "pan_card_front.jpg",
              category: "PAN Card",
              value: null,
            },
            {
              documentId: "dev-doc-addr-002",
              documentName: "electricity_bill_scan.png",
              category: "Address Proof",
              value: "42 MG Road, Bengaluru 560001",
            },
          ],
          note: "Upload Aadhaar Card or Passport to cross-verify residential address.",
        },
      ],
    };
  },
  getRules(): VerificationRule[] {
    return [
      {
        id: "rule-pan",
        category: "pan_card",
        categoryLabel: "PAN Card",
        version: 1,
        isActive: true,
        updatedAt: nowIso(),
        definition: {
          requiredFields: ["Full Name", "PAN Number", "Father's Name", "Date of Birth"],
          requiredVisualElements: ["Signature", "Photograph"],
          validityMaxAgeDays: null,
          acceptedSubtypes: ["Permanent Account Number Card"],
          qualityThresholds: {
            minBlurVariance: 100,
            minBrightness: 60,
            maxBrightness: 220,
            minResolutionWidth: 800,
            minResolutionHeight: 500,
          },
        },
      },
      {
        id: "rule-address",
        category: "address_proof",
        categoryLabel: "Address Proof",
        version: 2,
        isActive: true,
        updatedAt: nowIso(),
        definition: {
          requiredFields: ["Customer Name", "Residential Address", "Issue Date"],
          requiredVisualElements: ["Issuing Authority Header"],
          validityMaxAgeDays: 90,
          acceptedSubtypes: ["Utility Bill", "Aadhaar Card", "Passport", "Bank Statement"],
          qualityThresholds: {
            minBlurVariance: 100,
            minBrightness: 70,
            maxBrightness: 220,
            minResolutionWidth: 800,
            minResolutionHeight: 600,
          },
        },
      },
    ];
  },
  getReviewQueue(): AdminReviewItem[] {
    return [
      {
        reviewId: "rev-001",
        documentId: "dev-doc-addr-002",
        verificationId: "dev-ver-addr-002",
        fileName: "electricity_bill_scan.png",
        category: "Address Proof",
        customerEmail: "customer@example.com",
        readinessScore: 72,
        status: "REVIEW",
        warnings: [
          "Brightness below optimal threshold (68.4)",
          "Mandatory field 'Issue Date' could not be extracted",
        ],
        submittedAt: new Date(Date.now() - 1000 * 60 * 17).toISOString(),
        reviewerAction: null,
      },
    ];
  },
};


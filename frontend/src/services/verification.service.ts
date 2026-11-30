import { apiRequest } from "@/lib/api-client";
import { isMockModeEnabled } from "@/lib/utils";
import type { ConsistencyResponse } from "@/types/api";
import type {
  CheckOutcome,
  ConsistencyReport,
  CorrectionItem,
  VerificationResult,
  VerificationStatus,
} from "@/types/verification";
import { mockStore } from "./mock-data";

function normalizeVerificationPayload(
  raw: unknown,
  fallbackDocumentId: string
): VerificationResult {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const source =
    typeof obj.result === "object" && obj.result !== null
      ? (obj.result as Record<string, unknown>)
      : obj;

  const rawChecks = (source.checks ?? {}) as Record<string, unknown>;
  const rawClass = (rawChecks.documentClassification ?? {}) as Record<string, unknown>;
  const rawQual = (rawChecks.imageQuality ?? {}) as Record<string, unknown>;
  const rawInfo = (rawChecks.informationValidation ?? {}) as Record<string, unknown>;

  const score = Number(source.readinessScore ?? 0);
  const status = (source.status as VerificationStatus) || deriveStatusFromScore(score);

  const requestedCat = String(rawClass.requestedCategory ?? source.category ?? "Unknown");
  const detectedCat = String(rawClass.detectedCategory ?? "Unknown");
  const classMatches =
    rawClass.status === "WARNING" || rawClass.matches === null ? null : typeof rawClass.matches === "boolean"
      ? rawClass.matches
      : requestedCat.toLowerCase() === detectedCat.toLowerCase();

  const rawGuidance = Array.isArray(source.correctionGuidance)
    ? source.correctionGuidance
    : [];

  const correctionGuidance: CorrectionItem[] = rawGuidance.map((item, idx) => {
    if (typeof item === "string") {
      return {
        id: `guidance-${idx}`,
        checkType: "information",
        severity: status === "REJECTED" ? "critical" : "warning",
        title: "Recommended Action",
        whatWentWrong: item,
        whyItMatters: "Resolving this issue improves verification readiness.",
        howToFix: item,
      };
    }
    const g = item as Record<string, unknown>;
    return {
      id: String(g.id ?? `guidance-${idx}`),
      checkType: (g.checkType as CorrectionItem["checkType"]) ?? "information",
      severity: (g.severity as CorrectionItem["severity"]) ?? "warning",
      title: String(g.title ?? "Action Required"),
      whatWentWrong: String(g.whatWentWrong ?? ""),
      whyItMatters: String(g.whyItMatters ?? ""),
      howToFix: String(g.howToFix ?? ""),
    };
  });

  return {
    verificationId: String(source.verificationId ?? `ver-${fallbackDocumentId}`),
    documentId: String(source.documentId ?? fallbackDocumentId),
    fileName: String(source.fileName ?? "Uploaded Document"),
    category: String(source.category ?? requestedCat),
    status,
    readinessScore: score,
    verifiedAt: String(source.verifiedAt ?? new Date().toISOString()),
    processingTimeMs:
      typeof source.processingTimeMs === "number" ? source.processingTimeMs : undefined,
    suspiciousFlags: Array.isArray(source.suspiciousFlags)
      ? source.suspiciousFlags.map(String)
      : undefined,
    checks: {
      documentClassification: {
        status: (rawClass.status as CheckOutcome) ?? (classMatches ? "PASS" : "FAIL"),
        requestedCategory: requestedCat,
        detectedCategory: detectedCat,
        matches: classMatches,
        confidence: typeof rawClass.confidence === "number" ? rawClass.confidence : undefined,
        message: String(rawClass.message ?? ""),
        explanation: rawClass.explanation ? String(rawClass.explanation) : undefined,
      },
      imageQuality: {
        status: (rawQual.status as CheckOutcome) ?? "PASS",
        blur: (rawQual.blur as CheckOutcome) ?? "PASS",
        brightness: (rawQual.brightness as CheckOutcome) ?? "PASS",
        contrast: (rawQual.contrast as CheckOutcome) ?? "PASS",
        resolution: (rawQual.resolution as CheckOutcome) ?? "PASS",
        cropping: (rawQual.cropping as CheckOutcome) ?? "PASS",
        metrics: (rawQual.metrics as VerificationResult["checks"]["imageQuality"]["metrics"]) ?? undefined,
        message: String(rawQual.message ?? ""),
        instructions: Array.isArray(rawQual.instructions)
          ? rawQual.instructions.map(String)
          : [],
      },
      informationValidation: {
        status: (rawInfo.status as CheckOutcome) ?? "PASS",
        extractedFields:
          (rawInfo.extractedFields as Record<string, string | null>) ?? {},
        missingFields: Array.isArray(rawInfo.missingFields)
          ? rawInfo.missingFields.map(String)
          : [],
        dateValidation: (rawInfo.dateValidation as CheckOutcome) ?? "PASS",
        expiryStatus:
          (rawInfo.expiryStatus as VerificationResult["checks"]["informationValidation"]["expiryStatus"]) ??
          "UNKNOWN",
        issueDate: rawInfo.issueDate ? String(rawInfo.issueDate) : null,
        expiryDate: rawInfo.expiryDate ? String(rawInfo.expiryDate) : null,
        message: String(rawInfo.message ?? ""),
      },
    },
    correctionGuidance,
  };
}

function deriveStatusFromScore(score: number): VerificationStatus {
  if (score >= 85) return "ACCEPTED";
  if (score >= 50) return "REVIEW";
  return "REJECTED";
}

export async function verifyDocument(
  documentId: string,
  token?: string | null
): Promise<VerificationResult> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 900));
    return mockStore.verifyDocument(documentId);
  }

  const raw = await apiRequest<unknown>(`/documents/${documentId}/verify`, {
    method: "POST",
    token,
    timeoutMs: 60000,
  });

  return normalizeVerificationPayload(raw, documentId);
}

export async function getVerificationResult(
  documentId: string,
  token?: string | null
): Promise<VerificationResult> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 200));
    const existing = mockStore.getVerification(documentId);
    if (existing) return existing;
    return mockStore.verifyDocument(documentId);
  }

  const raw = await apiRequest<unknown>(`/documents/${documentId}/verification`, {
    token,
  });

  return normalizeVerificationPayload(raw, documentId);
}

export async function getConsistencyReport(
  token?: string | null
): Promise<ConsistencyReport> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 250));
    return mockStore.getConsistencyReport();
  }

  const response = await apiRequest<ConsistencyResponse | ConsistencyReport>(
    "/consistency",
    { token }
  );

  if ("report" in response) {
    return response.report;
  }
  return response;
}


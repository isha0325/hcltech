import type { DocumentCategoryId } from "./document";

export type VerificationStatus = "ACCEPTED" | "REVIEW" | "REJECTED";

export type CheckOutcome = "PASS" | "WARNING" | "FAIL";

export type ExpiryStatus = "VALID" | "EXPIRED" | "UNKNOWN" | "NOT_APPLICABLE";

export interface CheckGuidance {
  whatWentWrong: string;
  whyItMatters: string;
  howToFix: string;
}

export interface DocumentClassificationCheck {
  status: CheckOutcome;
  requestedCategory: string;
  detectedCategory: string;
  matches: boolean | null;
  confidence?: number;
  message: string;
  explanation?: string;
  guidance?: CheckGuidance;
}

export interface ImageQualityCheck {
  status: CheckOutcome;
  blur: CheckOutcome;
  brightness: CheckOutcome;
  contrast: CheckOutcome;
  resolution: CheckOutcome;
  cropping: CheckOutcome;
  metrics?: {
    laplacianVariance?: number;
    brightnessMean?: number;
    contrastStd?: number;
    width?: number;
    height?: number;
  };
  message: string;
  instructions: string[];
  guidance?: CheckGuidance;
}

export interface InformationValidationCheck {
  status: CheckOutcome;
  extractedFields: Record<string, string | null>;
  missingFields: string[];
  dateValidation: CheckOutcome;
  expiryStatus: ExpiryStatus;
  issueDate?: string | null;
  expiryDate?: string | null;
  message: string;
  guidance?: CheckGuidance;
}

export interface CorrectionItem {
  id: string;
  checkType: "classification" | "quality" | "information" | "tampering";
  severity: "critical" | "warning";
  title: string;
  whatWentWrong: string;
  whyItMatters: string;
  howToFix: string;
}

export interface VerificationResult {
  verificationId: string;
  documentId: string;
  fileName: string;
  category: DocumentCategoryId | string;
  status: VerificationStatus;
  readinessScore: number;
  verifiedAt: string;
  processingTimeMs?: number;
  suspiciousFlags?: string[];
  checks: {
    documentClassification: DocumentClassificationCheck;
    imageQuality: ImageQualityCheck;
    informationValidation: InformationValidationCheck;
  };
  correctionGuidance: CorrectionItem[];
}

export type VerificationStageId =
  | "uploading"
  | "quality_check"
  | "text_extraction"
  | "classification"
  | "final_verification";

export interface VerificationProgressState {
  stage: VerificationStageId;
  uploadPercent: number;
  message: string;
  isIndeterminateBackendWait: boolean;
}

export interface ConsistencyFieldComparison {
  field: "Name" | "Date of Birth" | "Address" | "Identification Number" | string;
  status: "MATCH" | "MISMATCH" | "INSUFFICIENT_DATA";
  similarityScore?: number;
  values: Array<{
    documentId: string;
    documentName: string;
    category: string;
    value: string | null;
  }>;
  note?: string;
}

export interface ConsistencyReport {
  sessionId: string;
  overallStatus: "CONSISTENT" | "DISCREPANCY_FOUND" | "PENDING";
  documentsCompared: number;
  lastCheckedAt: string;
  comparisons: ConsistencyFieldComparison[];
}


import { DocumentCategory } from './rules.types';

export type VerificationStatus = 'accepted' | 'review' | 'rejected';
export type CheckStatus = 'pass' | 'warning' | 'fail';

export interface CheckResult {
  name: 'quality' | 'relevance' | 'completeness' | 'authority' | 'validity' | 'suspicious';
  status: CheckStatus;
  score: number;
  maxScore: number;
  message: string;
  remediation?: string;
  details?: Record<string, unknown>;
}

export interface ImageQualityMetrics {
  blurScore: number;
  brightness: number;
  contrast: number;
  width: number;
  height: number;
  isCropped: boolean;
  isReadable: boolean;
  isLowContrast?: boolean;
  improvementTips?: string[];
  issues: string[];
}

export interface OcrExtractionResult {
  rawText: string;
  confidence: number;
  extractedDates: string[];
  detectedIds: string[];
  wordCount: number;
}

export interface TamperingSignals {
  isSuspicious: boolean;
  elaScore: number;
  fontInconsistencyScore: number;
  duplicateDetected: boolean;
  reasons: string[];
}

export interface CvOcrAnalysisResponse {
  quality: ImageQualityMetrics;
  ocr: OcrExtractionResult;
  tampering: TamperingSignals;
  pageCount: number;
}

export interface ExtractedDocumentFields {
  name?: string | null;
  dob?: string | null;
  idNumber?: string | null;
  address?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  authorityName?: string | null;
  authorityDesignation?: string | null;
  accountNumber?: string | null;
  statementPeriod?: string | null;
  institutionName?: string | null;
  marksOrGrade?: string | null;
}

export interface VisualElementChecks {
  hasPhoto: boolean;
  hasSignature: boolean;
  hasOfficialStamp: boolean;
  hasDeclaration: boolean;
  appearsComplete: boolean;
  missingElements: string[];
}

export interface CorrectionGuidance {
  summary: string;
  steps: string[];
}

export interface GeminiVisionAnalysis {
  detectedDocumentType: string;
  matchesRequestedCategory: boolean;
  relevanceConfidence: number;
  extractedFields: ExtractedDocumentFields;
  visualChecks: VisualElementChecks;
  suspiciousIndicators: string[];
  correctionGuidance: CorrectionGuidance;
}

export interface VerificationReport {
  documentId: string;
  sessionId: string;
  category: DocumentCategory;
  readinessScore: number;
  status: VerificationStatus;
  checks: CheckResult[];
  extractedFields: ExtractedDocumentFields;
  correctionGuidance: CorrectionGuidance;
  ruleVersionUsed: number;
  evaluatedAt: string;
}

export interface ConsistencyMismatch {
  field: 'name' | 'dob' | 'idNumber' | 'address';
  severity: 'warning' | 'critical';
  values: Array<{
    documentId: string;
    category: DocumentCategory;
    value: string;
  }>;
  message: string;
}

export interface SessionConsistencyReport {
  sessionId: string;
  isConsistent: boolean;
  comparedDocumentCount: number;
  mismatches: ConsistencyMismatch[];
  checkedAt: string;
}

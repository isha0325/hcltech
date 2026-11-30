import type { DocumentCategoryId, DocumentItem } from "./document";
import type { AdminReviewItem, VerificationRule } from "./rules";
import type { ConsistencyReport, VerificationResult } from "./verification";

export interface ApiErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: unknown;
}

export interface UploadDocumentResponse {
  success: boolean;
  documentId: string;
  message: string;
  fileName?: string;
  category?: DocumentCategoryId;
}

export interface VerifyDocumentResponse {
  success: boolean;
  result: VerificationResult;
}

export interface DashboardStats {
  totalUploaded: number;
  verifiedCount: number;
  acceptedCount: number;
  reviewCount: number;
  rejectedCount: number;
  requiresAttentionCount: number;
  onboardingProgressPercent: number;
  requiredCategoriesCount: number;
  completedCategoriesCount: number;
  recentActivity: DocumentItem[];
  isPlaceholder?: boolean;
}

export interface DocumentHistoryResponse {
  success: boolean;
  documents: DocumentItem[];
}

export interface RulesListResponse {
  success: boolean;
  rules: VerificationRule[];
}

export interface ReviewQueueResponse {
  success: boolean;
  items: AdminReviewItem[];
}

export interface ConsistencyResponse {
  success: boolean;
  report: ConsistencyReport;
}


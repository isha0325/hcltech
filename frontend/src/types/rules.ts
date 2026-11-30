import type { DocumentCategoryId } from "./document";

export interface DynamicRuleDefinition {
  requiredFields: string[];
  requiredVisualElements: string[];
  validityMaxAgeDays: number | null;
  acceptedSubtypes: string[];
  qualityThresholds: {
    minBlurVariance: number;
    minBrightness: number;
    maxBrightness: number;
    minResolutionWidth: number;
    minResolutionHeight: number;
  };
}

export interface VerificationRule {
  id: string;
  category: DocumentCategoryId;
  categoryLabel: string;
  version: number;
  isActive: boolean;
  updatedAt: string;
  definition: DynamicRuleDefinition;
}

export interface AdminReviewItem {
  reviewId: string;
  documentId: string;
  verificationId: string;
  fileName: string;
  category: DocumentCategoryId | string;
  customerEmail?: string;
  readinessScore: number;
  status: "REVIEW" | "ACCEPTED" | "REJECTED";
  warnings: string[];
  previewUrl?: string;
  submittedAt: string;
  reviewerAction?: "APPROVE" | "REJECT" | "REQUEST_REUPLOAD" | null;
  reviewNotes?: string;
}


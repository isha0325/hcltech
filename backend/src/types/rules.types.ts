export type BuiltInDocumentCategory =
  | 'aadhaar_card'
  | 'pan_card'
  | 'income_certificate'
  | 'bank_statement'
  | 'address_proof'
  | 'agreement'
  | 'passport'
  | 'academic_certificate';

export type DocumentCategory = BuiltInDocumentCategory | (string & {});

export interface QualityThresholds {
  minBlurVariance: number;
  minBrightness: number;
  maxBrightness: number;
  minWidthPx: number;
  minHeightPx: number;
  maxCropBorderRatio: number;
}

export interface RuleWeights {
  quality: number;
  relevance: number;
  completeness: number;
  authority: number;
  validity: number;
  suspicious: number;
}

export interface DynamicRule {
  id: string;
  category: DocumentCategory;
  displayName: string;
  description: string;
  requiredFields: string[];
  requiredVisualElements: string[];
  acceptedSubtypes: string[];
  validityMaxAgeDays: number | null;
  requiresExpiryDate: boolean;
  minPages: number;
  idNumberRegex: string | null;
  qualityThresholds: QualityThresholds;
  weights: RuleWeights;
  isActive: boolean;
  version: number;
  updatedBy: string | null;
  updatedAt: string;
}

export interface UpsertDynamicRuleInput {
  category: DocumentCategory;
  displayName: string;
  description?: string;
  requiredFields: string[];
  requiredVisualElements: string[];
  acceptedSubtypes?: string[];
  validityMaxAgeDays?: number | null;
  requiresExpiryDate?: boolean;
  minPages?: number;
  idNumberRegex?: string | null;
  qualityThresholds?: Partial<QualityThresholds>;
  weights?: Partial<RuleWeights>;
  isActive?: boolean;
}

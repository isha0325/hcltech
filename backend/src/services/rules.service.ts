import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import {
  DynamicRule,
  QualityThresholds,
  RuleWeights,
  UpsertDynamicRuleInput,
} from '../types/rules.types';

const DEFAULT_QUALITY_THRESHOLDS: QualityThresholds = {
  minBlurVariance: 100,
  minBrightness: 50,
  maxBrightness: 220,
  minWidthPx: 600,
  minHeightPx: 400,
  maxCropBorderRatio: 0.05,
};

const DEFAULT_WEIGHTS: RuleWeights = {
  quality: 25,
  relevance: 20,
  completeness: 20,
  authority: 15,
  validity: 10,
  suspicious: 10,
};

const FALLBACK_RULES: Record<string, Omit<DynamicRule, 'id' | 'updatedBy' | 'updatedAt'>> = {
  aadhaar_card: {
    category: 'aadhaar_card',
    displayName: 'Aadhaar Card',
    description: 'Government of India Aadhaar identity document',
    requiredFields: ['name', 'idNumber'],
    requiredVisualElements: ['photo'],
    acceptedSubtypes: ['Aadhaar Card', 'e-Aadhaar'],
    validityMaxAgeDays: null,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: '^\\d{4}\\s?\\d{4}\\s?\\d{4}$',
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  pan_card: {
    category: 'pan_card',
    displayName: 'PAN Card',
    description: 'Permanent Account Number card issued by Income Tax Department',
    requiredFields: ['name', 'dob', 'idNumber'],
    requiredVisualElements: ['photo', 'signature'],
    acceptedSubtypes: ['PAN Card', 'e-PAN'],
    validityMaxAgeDays: null,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: '^[A-Z]{5}[0-9]{4}[A-Z]$',
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  income_certificate: {
    category: 'income_certificate',
    displayName: 'Income Certificate',
    description: 'Official income certificate issued by competent revenue authority',
    requiredFields: ['name', 'issueDate', 'authorityName'],
    requiredVisualElements: ['signature', 'official_stamp'],
    acceptedSubtypes: ['Income Certificate'],
    validityMaxAgeDays: 365,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: null,
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  bank_statement: {
    category: 'bank_statement',
    displayName: 'Bank Statement',
    description: 'Recent bank account statement showing account details and period',
    requiredFields: ['name', 'accountNumber', 'statementPeriod'],
    requiredVisualElements: [],
    acceptedSubtypes: ['Bank Statement', 'e-Statement'],
    validityMaxAgeDays: 180,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: null,
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  address_proof: {
    category: 'address_proof',
    displayName: 'Address Proof',
    description: 'Accepted proof of residential address (excludes PAN card)',
    requiredFields: ['name', 'address'],
    requiredVisualElements: [],
    acceptedSubtypes: [
      'Aadhaar Card',
      'Passport',
      'Utility Bill',
      'Driving License',
      'Voter ID',
      'Rental Agreement',
    ],
    validityMaxAgeDays: 90,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: null,
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  agreement: {
    category: 'agreement',
    displayName: 'Agreement',
    description: 'Signed customer or legal agreement with declaration',
    requiredFields: ['name'],
    requiredVisualElements: ['signature', 'declaration'],
    acceptedSubtypes: ['Agreement', 'Contract', 'Rental Agreement'],
    validityMaxAgeDays: null,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: null,
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  passport: {
    category: 'passport',
    displayName: 'Passport',
    description: 'Valid national passport with photograph and expiry date',
    requiredFields: ['name', 'dob', 'idNumber', 'expiryDate'],
    requiredVisualElements: ['photo', 'signature'],
    acceptedSubtypes: ['Passport'],
    validityMaxAgeDays: null,
    requiresExpiryDate: true,
    minPages: 1,
    idNumberRegex: '^[A-Z][0-9]{7}$',
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
  academic_certificate: {
    category: 'academic_certificate',
    displayName: 'Academic Certificate',
    description: 'Educational marksheet or degree certificate',
    requiredFields: ['name', 'institutionName', 'marksOrGrade'],
    requiredVisualElements: ['signature', 'official_stamp'],
    acceptedSubtypes: ['Marksheet', 'Degree Certificate', 'Academic Certificate'],
    validityMaxAgeDays: null,
    requiresExpiryDate: false,
    minPages: 1,
    idNumberRegex: null,
    qualityThresholds: DEFAULT_QUALITY_THRESHOLDS,
    weights: DEFAULT_WEIGHTS,
    isActive: true,
    version: 1,
  },
};

function mapRowToDynamicRule(row: Record<string, unknown>): DynamicRule {
  return {
    id: String(row.id),
    category: String(row.category),
    displayName: String(row.display_name),
    description: String(row.description ?? ''),
    requiredFields: (row.required_fields as string[]) ?? [],
    requiredVisualElements: (row.required_visual_elements as string[]) ?? [],
    acceptedSubtypes: (row.accepted_subtypes as string[]) ?? [],
    validityMaxAgeDays:
      row.validity_max_age_days !== null && row.validity_max_age_days !== undefined
        ? Number(row.validity_max_age_days)
        : null,
    requiresExpiryDate: Boolean(row.requires_expiry_date),
    minPages: Number(row.min_pages ?? 1),
    idNumberRegex: row.id_number_regex ? String(row.id_number_regex) : null,
    qualityThresholds: {
      ...DEFAULT_QUALITY_THRESHOLDS,
      ...((row.quality_thresholds as Partial<QualityThresholds>) ?? {}),
    },
    weights: {
      ...DEFAULT_WEIGHTS,
      ...((row.weights as Partial<RuleWeights>) ?? {}),
    },
    isActive: Boolean(row.is_active),
    version: Number(row.version ?? 1),
    updatedBy: row.updated_by ? String(row.updated_by) : null,
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

/**
 * Fetches the active verification rule for a document category.
 * Falls back to built-in defaults if the database is not yet seeded.
 */
export async function getActiveRuleForCategory(category: string): Promise<DynamicRule> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('dynamic_rules')
      .select('*')
      .eq('category', category)
      .eq('is_active', true)
      .maybeSingle();

    if (!error && data) {
      return mapRowToDynamicRule(data as Record<string, unknown>);
    }
  } catch {
    // Fall back to in-memory rule if Supabase is unavailable during local unit testing
  }

  const fallback = FALLBACK_RULES[category];
  if (!fallback) {
    throw new AppError(404, 'RULE_NOT_FOUND', `No active verification rule for category: ${category}`);
  }

  return {
    id: `fallback-${category}`,
    ...fallback,
    updatedBy: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function listAllRules(includeInactive = false): Promise<DynamicRule[]> {
  const supabase = getSupabaseClient();
  let query = supabase.from('dynamic_rules').select('*').order('category', { ascending: true });
  if (!includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;
  if (error) {
    throw new AppError(500, 'RULES_FETCH_FAILED', `Failed to load rules: ${error.message}`);
  }

  return (data ?? []).map((row) => mapRowToDynamicRule(row as Record<string, unknown>));
}

export async function upsertRule(
  input: UpsertDynamicRuleInput,
  updatedBy: string
): Promise<DynamicRule> {
  const supabase = getSupabaseClient();

  const { data: existing } = await supabase
    .from('dynamic_rules')
    .select('version, quality_thresholds, weights')
    .eq('category', input.category)
    .maybeSingle();

  const nextVersion = existing ? Number(existing.version) + 1 : 1;

  const payload = {
    category: input.category,
    display_name: input.displayName,
    description: input.description ?? '',
    required_fields: input.requiredFields,
    required_visual_elements: input.requiredVisualElements,
    accepted_subtypes: input.acceptedSubtypes ?? [input.displayName],
    validity_max_age_days: input.validityMaxAgeDays ?? null,
    requires_expiry_date: input.requiresExpiryDate ?? false,
    min_pages: input.minPages ?? 1,
    id_number_regex: input.idNumberRegex ?? null,
    quality_thresholds: {
      ...DEFAULT_QUALITY_THRESHOLDS,
      ...((existing?.quality_thresholds as Partial<QualityThresholds>) ?? {}),
      ...(input.qualityThresholds ?? {}),
    },
    weights: {
      ...DEFAULT_WEIGHTS,
      ...((existing?.weights as Partial<RuleWeights>) ?? {}),
      ...(input.weights ?? {}),
    },
    is_active: input.isActive ?? true,
    version: nextVersion,
    updated_by: updatedBy,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('dynamic_rules')
    .upsert(payload, { onConflict: 'category' })
    .select('*')
    .single();

  if (error || !data) {
    throw new AppError(500, 'RULE_UPSERT_FAILED', `Failed to save rule: ${error?.message}`);
  }

  return mapRowToDynamicRule(data as Record<string, unknown>);
}

export async function toggleRuleActive(
  category: string,
  isActive: boolean,
  updatedBy: string
): Promise<DynamicRule> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('dynamic_rules')
    .update({ is_active: isActive, updated_by: updatedBy, updated_at: new Date().toISOString() })
    .eq('category', category)
    .select('*')
    .single();

  if (error || !data) {
    throw new AppError(404, 'RULE_NOT_FOUND', `Rule not found for category: ${category}`);
  }

  return mapRowToDynamicRule(data as Record<string, unknown>);
}

import { DynamicRule } from '../../types/rules.types';
import { CheckResult, GeminiVisionAnalysis } from '../../types/verification.types';

/**
 * Validates required signatures, official stamps/seals, photographs, and issuing authority details.
 */
export function validateAuthority(
  gemini: GeminiVisionAnalysis | null,
  rule: DynamicRule
): CheckResult {
  const maxScore = rule.weights.authority;
  const required = rule.requiredVisualElements.filter((el) =>
    ['signature', 'official_stamp', 'photo'].includes(el)
  );

  if (required.length === 0 && !rule.requiredFields.includes('authorityName')) {
    return {
      name: 'authority',
      status: 'pass',
      score: maxScore,
      maxScore,
      message: 'No mandatory signature or authority stamp required for this category.',
    };
  }

  if (!gemini) {
    return {
      name: 'authority',
      status: 'warning',
      score: Math.round(maxScore * 0.5),
      maxScore,
      message: 'Signature and authority verification requires manual review.',
    };
  }

  const missing: string[] = [];
  if (required.includes('signature') && !gemini.visualChecks.hasSignature) {
    missing.push('signature');
  }
  if (required.includes('official_stamp') && !gemini.visualChecks.hasOfficialStamp) {
    missing.push('official stamp/seal');
  }
  if (required.includes('photo') && !gemini.visualChecks.hasPhoto) {
    missing.push('photograph');
  }
  if (
    rule.requiredFields.includes('authorityName') &&
    !gemini.extractedFields.authorityName
  ) {
    missing.push('issuing authority details');
  }

  if (missing.length === 0) {
    return {
      name: 'authority',
      status: 'pass',
      score: maxScore,
      maxScore,
      message: 'Required authorization, signature, and visual elements are present.',
    };
  }

  const ratio = missing.length / Math.max(1, required.length + 1);
  return {
    name: 'authority',
    status: 'fail',
    score: Math.max(0, Math.round(maxScore * (1 - ratio))),
    maxScore,
    message: `Missing mandatory authorization element(s): ${missing.join(', ')}.`,
    remediation: `Upload a version of your ${rule.displayName} that clearly shows the ${missing.join(', ')}.`,
    details: { missing },
  };
}

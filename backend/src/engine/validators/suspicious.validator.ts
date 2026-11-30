import { DynamicRule } from '../../types/rules.types';
import {
  CheckResult,
  CvOcrAnalysisResponse,
  GeminiVisionAnalysis,
} from '../../types/verification.types';

/**
 * Evaluates tampering, font inconsistency, duplicate file hashes, and AI suspicion flags.
 */
export function validateSuspicious(
  cvOcr: CvOcrAnalysisResponse,
  gemini: GeminiVisionAnalysis | null,
  rule: DynamicRule,
  isDuplicateFile: boolean
): CheckResult {
  const maxScore = rule.weights.suspicious;
  const reasons: string[] = [...cvOcr.tampering.reasons];

  if (isDuplicateFile || cvOcr.tampering.duplicateDetected) {
    reasons.push('Duplicate document detected in system');
  }

  if (gemini && gemini.suspiciousIndicators.length > 0) {
    reasons.push(...gemini.suspiciousIndicators);
  }

  const flagged = cvOcr.tampering.isSuspicious || reasons.length > 0;

  if (flagged) {
    return {
      name: 'suspicious',
      status: 'warning',
      score: 0,
      maxScore,
      message: `Potential anomalies detected for manual review: ${reasons.join('; ')}`,
      remediation: 'This document has been flagged for manual verification by a compliance reviewer.',
      details: {
        elaScore: cvOcr.tampering.elaScore,
        fontInconsistencyScore: cvOcr.tampering.fontInconsistencyScore,
        reasons,
      },
    };
  }

  return {
    name: 'suspicious',
    status: 'pass',
    score: maxScore,
    maxScore,
    message: 'No tampering, duplicate, or formatting anomalies detected.',
  };
}

import { DynamicRule } from '../types/rules.types';
import {
  CheckResult,
  CvOcrAnalysisResponse,
  GeminiVisionAnalysis,
} from '../types/verification.types';
import { validateQuality } from './validators/quality.validator';
import { validateRelevance } from './validators/relevance.validator';
import { validateCompleteness } from './validators/completeness.validator';
import { validateAuthority } from './validators/authority.validator';
import { validateValidity } from './validators/validity.validator';
import { validateSuspicious } from './validators/suspicious.validator';

export interface RuleEvaluationOutput {
  checks: CheckResult[];
  hasHardFail: boolean;
  hasSuspiciousFlag: boolean;
}

/**
 * Runs all 6 verification validators uniformly against the active dynamic rule.
 */
export function evaluateDocumentRules(
  cvOcr: CvOcrAnalysisResponse,
  gemini: GeminiVisionAnalysis | null,
  rule: DynamicRule,
  isDuplicateFile: boolean
): RuleEvaluationOutput {
  const checks: CheckResult[] = [
    validateQuality(cvOcr, rule),
    validateRelevance(gemini, rule),
    validateCompleteness(cvOcr, gemini, rule),
    validateAuthority(gemini, rule),
    validateValidity(cvOcr, gemini, rule),
    validateSuspicious(cvOcr, gemini, rule, isDuplicateFile),
  ];

  const qualityCheck = checks.find((c) => c.name === 'quality');
  const relevanceCheck = checks.find((c) => c.name === 'relevance');
  const validityCheck = checks.find((c) => c.name === 'validity');
  const suspiciousCheck = checks.find((c) => c.name === 'suspicious');

  const hasHardFail =
    qualityCheck?.status === 'fail' ||
    relevanceCheck?.status === 'fail' ||
    validityCheck?.status === 'fail';

  const hasSuspiciousFlag = suspiciousCheck?.status !== 'pass';

  return {
    checks,
    hasHardFail,
    hasSuspiciousFlag,
  };
}

import {
  CheckResult,
  CorrectionGuidance,
  GeminiVisionAnalysis,
  VerificationStatus,
} from '../types/verification.types';

export interface ReadinessResult {
  readinessScore: number;
  status: VerificationStatus;
}

/**
 * Computes the 0-100 Document Readiness Score and three-tier status
 * ('accepted' | 'review' | 'rejected') from check results and hard-fail/suspicious flags.
 */
export function computeReadinessScore(
  checks: CheckResult[],
  hasHardFail: boolean,
  hasSuspiciousFlag: boolean
): ReadinessResult {
  const totalScore = checks.reduce((sum, c) => sum + c.score, 0);
  const totalMax = checks.reduce((sum, c) => sum + c.maxScore, 0);
  const readinessScore = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

  let status: VerificationStatus;
  if (hasHardFail || readinessScore < 50) {
    status = 'rejected';
  } else if (hasSuspiciousFlag || readinessScore < 85 ||
    checks.some(check => check.name === 'relevance' && check.status === 'warning')) {
    status = 'review';
  } else {
    status = 'accepted';
  }

  return { readinessScore, status };
}

/**
 * Combines deterministic validator remediations with Gemini Vision correction guidance.
 */
export function buildCorrectionGuidance(
  checks: CheckResult[],
  status: VerificationStatus,
  gemini: GeminiVisionAnalysis | null
): CorrectionGuidance {
  if (status === 'accepted') {
    return {
      summary: 'Document passed all verification checks and is ready for submission.',
      steps: [],
    };
  }

  const steps: string[] = [];
  for (const check of checks) {
    if (check.status !== 'pass' && check.remediation && !steps.includes(check.remediation)) {
      steps.push(check.remediation);
    }
  }

  if (gemini?.correctionGuidance?.steps) {
    for (const step of gemini.correctionGuidance.steps) {
      if (step && !steps.includes(step)) {
        steps.push(step);
      }
    }
  }

  const summary =
    gemini?.correctionGuidance?.summary ||
    (status === 'rejected'
      ? 'Document could not be accepted. Please resolve the listed issues and re-upload.'
      : 'Document requires manual review before final approval.');

  return { summary, steps };
}


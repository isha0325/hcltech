import { DynamicRule } from '../../types/rules.types';
import {
  CheckResult,
  CvOcrAnalysisResponse,
  GeminiVisionAnalysis,
} from '../../types/verification.types';

function parseDateSafe(raw?: string | null): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Deterministically validates expiry dates and maximum permitted document age.
 */
export function validateValidity(
  cvOcr: CvOcrAnalysisResponse,
  gemini: GeminiVisionAnalysis | null,
  rule: DynamicRule
): CheckResult {
  const maxScore = rule.weights.validity;
  const now = new Date();

  const expiryRaw = gemini?.extractedFields.expiryDate ?? null;
  const issueRaw = gemini?.extractedFields.issueDate ?? cvOcr.ocr.extractedDates[0] ?? null;

  const expiryDate = parseDateSafe(expiryRaw);
  const issueDate = parseDateSafe(issueRaw);

  if (rule.requiresExpiryDate && !expiryDate) {
    return {
      name: 'validity',
      status: 'warning',
      score: Math.round(maxScore * 0.4),
      maxScore,
      message: 'Expiry date is required for this document but could not be clearly read.',
      remediation: 'Ensure the expiry date on the document is clearly visible and uncropped.',
    };
  }

  if (expiryDate && expiryDate.getTime() < now.getTime()) {
    return {
      name: 'validity',
      status: 'fail',
      score: 0,
      maxScore,
      message: `Document expired on ${expiryDate.toISOString().slice(0, 10)}.`,
      remediation: `Please upload a current, non-expired ${rule.displayName}.`,
      details: { expiryDate: expiryDate.toISOString().slice(0, 10) },
    };
  }

  if (rule.validityMaxAgeDays !== null) {
    if (!issueDate) {
      return {
        name: 'validity',
        status: 'warning',
        score: Math.round(maxScore * 0.5),
        maxScore,
        message: `Issue date could not be verified (must be within ${rule.validityMaxAgeDays} days).`,
        remediation: 'Ensure the document issue date is clearly visible.',
      };
    }

    const ageDays = Math.floor((now.getTime() - issueDate.getTime()) / (1000 * 60 * 60 * 24));
    if (ageDays > rule.validityMaxAgeDays) {
      return {
        name: 'validity',
        status: 'fail',
        score: 0,
        maxScore,
        message: `Document is ${ageDays} days old, exceeding the ${rule.validityMaxAgeDays}-day limit.`,
        remediation: `Upload a ${rule.displayName} issued within the last ${rule.validityMaxAgeDays} days.`,
        details: { issueDate: issueDate.toISOString().slice(0, 10), ageDays },
      };
    }
  }

  return {
    name: 'validity',
    status: 'pass',
    score: maxScore,
    maxScore,
    message: 'Document dates are within valid limits.',
    details: {
      issueDate: issueDate?.toISOString().slice(0, 10) ?? null,
      expiryDate: expiryDate?.toISOString().slice(0, 10) ?? null,
    },
  };
}

import { DynamicRule } from '../../types/rules.types';
import {
  CheckResult,
  CvOcrAnalysisResponse,
  ExtractedDocumentFields,
  GeminiVisionAnalysis,
} from '../../types/verification.types';

/**
 * Checks required fields, ID number format, page count, and declaration completeness.
 */
export function validateCompleteness(
  cvOcr: CvOcrAnalysisResponse,
  gemini: GeminiVisionAnalysis | null,
  rule: DynamicRule
): CheckResult {
  const maxScore = rule.weights.completeness;
  const missing: string[] = [];
  const formatIssues: string[] = [];

  if (cvOcr.pageCount < rule.minPages) {
    missing.push(`minimum ${rule.minPages} page(s) (found ${cvOcr.pageCount})`);
  }

  if (!gemini) {
    return {
      name: 'completeness',
      status: 'warning',
      score: Math.round(maxScore * 0.5),
      maxScore,
      message: 'Completeness requires manual review because AI field extraction was unavailable.',
    };
  }

  const fields = gemini.extractedFields as Record<string, string | null | undefined>;
  for (const field of rule.requiredFields) {
    const value = fields[field];
    if (!value || String(value).trim() === '') {
      missing.push(field);
    }
  }

  if (rule.idNumberRegex && fields.idNumber) {
    try {
      const regex = new RegExp(rule.idNumberRegex);
      if (!regex.test(fields.idNumber.trim())) {
        formatIssues.push(`ID number "${fields.idNumber}" does not match expected format`);
      }
    } catch {
      // Ignore malformed admin regex rather than crashing verification
    }
  }

  if (
    rule.requiredVisualElements.includes('declaration') &&
    !gemini.visualChecks.hasDeclaration
  ) {
    missing.push('declaration section');
  }

  if (!gemini.visualChecks.appearsComplete && gemini.visualChecks.missingElements.length > 0) {
    for (const el of gemini.visualChecks.missingElements) {
      if (!missing.includes(el)) {
        missing.push(el);
      }
    }
  }

  const totalIssues = missing.length + formatIssues.length;
  if (totalIssues === 0) {
    return {
      name: 'completeness',
      status: 'pass',
      score: maxScore,
      maxScore,
      message: 'All mandatory fields and required pages are present.',
    };
  }

  const penaltyRatio = Math.min(1, totalIssues / Math.max(1, rule.requiredFields.length + 1));
  const score = Math.max(0, Math.round(maxScore * (1 - penaltyRatio)));
  const status = totalIssues >= 2 || formatIssues.length > 0 ? 'fail' : 'warning';

  const parts: string[] = [];
  if (missing.length > 0) parts.push(`Missing: ${missing.join(', ')}`);
  if (formatIssues.length > 0) parts.push(formatIssues.join('; '));

  return {
    name: 'completeness',
    status,
    score,
    maxScore,
    message: parts.join('. '),
    remediation: 'Ensure all pages and mandatory fields are clearly visible and uncropped.',
    details: { missing, formatIssues, extractedFields: fields as ExtractedDocumentFields },
  };
}

import { VerificationReport } from '../types/verification.types';

function toOutcome(status: 'pass' | 'warning' | 'fail'): 'PASS' | 'WARNING' | 'FAIL' {
  if (status === 'pass') return 'PASS';
  if (status === 'warning') return 'WARNING';
  return 'FAIL';
}

/**
 * Formats a VerificationReport into the nested shape expected by frontend/src/services/verification.service.ts.
 */
export function formatVerificationForFrontend(
  report: VerificationReport,
  fileName = 'Uploaded Document'
) {
  const quality = report.checks.find((c) => c.name === 'quality');
  const relevance = report.checks.find((c) => c.name === 'relevance');
  const completeness = report.checks.find((c) => c.name === 'completeness');
  const validity = report.checks.find((c) => c.name === 'validity');
  const authority = report.checks.find((c) => c.name === 'authority');
  const suspicious = report.checks.find((c) => c.name === 'suspicious');

  const relevanceDetails = (relevance?.details ?? {}) as Record<string, unknown>;
  const completenessDetails = (completeness?.details ?? {}) as Record<string, unknown>;
  const qualityDetails = (quality?.details ?? {}) as Record<string, unknown>;
  // Older saved reports have only a summary. Match explicit failure wording
  // so a passing summary mentioning "resolution" does not become a failure.
  const summary = quality?.status === 'pass' ? '' : quality?.message.toLowerCase() ?? '';
  const validityDetails = validity?.details ?? {};

  const guidanceItems = report.checks
    .filter((c) => c.status !== 'pass')
    .map((c, idx) => ({
      id: `check-${c.name}-${idx}`,
      checkType:
        c.name === 'relevance'
          ? 'classification'
          : c.name === 'quality'
            ? 'quality'
            : 'information',
      severity: c.status === 'fail' ? 'critical' : 'warning',
      title: `${c.name.charAt(0).toUpperCase() + c.name.slice(1)} Check`,
      whatWentWrong: c.message,
      whyItMatters: 'Resolving this ensures your document passes pre-submission verification.',
      howToFix: c.remediation ?? report.correctionGuidance.summary,
    }));

  return {
    verificationId: `ver-${report.documentId}`,
    documentId: report.documentId,
    sessionId: report.sessionId,
    fileName,
    category: report.category,
    status: report.status.toUpperCase(),
    readinessScore: report.readinessScore,
    verifiedAt: report.evaluatedAt,
    suspiciousFlags:
      suspicious && suspicious.status !== 'pass' ? [suspicious.message] : [],
    checks: {
      documentClassification: {
        status: toOutcome(relevance?.status ?? 'warning'),
        requestedCategory: report.category,
        detectedCategory: String(
          relevanceDetails.detectedDocumentType ?? 'Unverified (Manual Review)'
        ),
        matches: relevance?.status === 'pass' ? true : relevance?.status === 'fail' ? false : null,
        confidence:
          typeof relevanceDetails.relevanceConfidence === 'number'
            ? relevanceDetails.relevanceConfidence
            : undefined,
        message: relevance?.message ?? '',
      },
      imageQuality: {
        status: toOutcome(quality?.status ?? 'pass'),
        blur: qualityDetails.blur ?? (/blurry/.test(summary) ? toOutcome(quality!.status) : 'PASS'),
        brightness: qualityDetails.exposure ?? (/too dark|overexposed|glare/.test(summary) ? 'WARNING' : 'PASS'),
        contrast: qualityDetails.contrastCheck ?? (/low contrast/.test(summary) ? 'FAIL' : 'PASS'),
        resolution: qualityDetails.resolution ?? (/resolution too low|low resolution/.test(summary) ? 'FAIL' : 'PASS'),
        cropping: qualityDetails.cropping ?? (/edges.*cropped/.test(summary) ? 'FAIL' : 'PASS'),
        metrics: qualityDetails,
        message: quality?.message ?? '',
        instructions: Array.isArray(qualityDetails.instructions) && qualityDetails.instructions.length
          ? qualityDetails.instructions : quality?.remediation ? [quality.remediation] : [],
      },
      informationValidation: {
        status: toOutcome(
          completeness?.status === 'fail' ||
            validity?.status === 'fail' ||
            authority?.status === 'fail'
            ? 'fail'
            : completeness?.status === 'warning' ||
                validity?.status === 'warning' ||
                authority?.status === 'warning'
              ? 'warning'
              : 'pass'
        ),
        extractedFields: report.extractedFields,
        missingFields: Array.isArray(completenessDetails.missing)
          ? completenessDetails.missing
          : [],
        dateValidation: toOutcome(validity?.status ?? 'pass'),
        expiryStatus: validityDetails.expiryStatus ??
          (validity?.status === 'fail' && validityDetails.expiryDate ? 'EXPIRED' :
            validity?.status === 'pass' && validityDetails.expiryDate ? 'VALID' :
            validity?.status === 'pass' ? 'NOT_APPLICABLE' : 'UNKNOWN'),
        issueDate: report.extractedFields.issueDate ?? null,
        expiryDate: report.extractedFields.expiryDate ?? null,
        message: [completeness?.message, authority?.message, validity?.message]
          .filter(Boolean)
          .join(' | '),
      },
    },
    correctionGuidance: guidanceItems,
  };
}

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
        detectedCategory: String(relevanceDetails.detectedDocumentType ?? report.category),
        matches: relevance?.status !== 'fail',
        confidence:
          typeof relevanceDetails.relevanceConfidence === 'number'
            ? relevanceDetails.relevanceConfidence
            : undefined,
        message: relevance?.message ?? '',
      },
      imageQuality: {
        status: toOutcome(quality?.status ?? 'pass'),
        blur: quality?.message.toLowerCase().includes('blur') ? 'FAIL' : 'PASS',
        brightness: quality?.message.toLowerCase().includes('dark') ||
          quality?.message.toLowerCase().includes('glare')
          ? 'WARNING'
          : 'PASS',
        contrast: 'PASS',
        resolution: quality?.message.toLowerCase().includes('resolution') ? 'FAIL' : 'PASS',
        cropping: quality?.message.toLowerCase().includes('cropped') ? 'FAIL' : 'PASS',
        metrics: qualityDetails,
        message: quality?.message ?? '',
        instructions: quality?.remediation ? [quality.remediation] : [],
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
        expiryStatus: validity?.status === 'fail' ? 'EXPIRED' : 'VALID',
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

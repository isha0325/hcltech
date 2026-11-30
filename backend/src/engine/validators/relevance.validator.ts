import { DynamicRule } from '../../types/rules.types';
import { CheckResult, GeminiVisionAnalysis } from '../../types/verification.types';

/**
 * Verifies whether the uploaded document matches the requested document category.
 */
export function validateRelevance(
  gemini: GeminiVisionAnalysis | null,
  rule: DynamicRule
): CheckResult {
  const maxScore = rule.weights.relevance;

  if (!gemini) {
    return {
      name: 'relevance',
      status: 'warning',
      score: Math.round(maxScore * 0.5),
      maxScore,
      message: 'Document category could not be verified automatically; routed for manual review.',
    };
  }

  const normalize = (value: string) => value.trim().toLowerCase().replace(/[_-]+/g, ' ');
  const normalizedDetected = normalize(gemini.detectedDocumentType);
  if (normalizedDetected === 'unknown' || gemini.relevanceConfidence < 0.7) {
    return {
      name: 'relevance', status: 'warning', score: Math.round(maxScore * 0.7), maxScore,
      message: 'The document category needs manual confirmation.',
      details: { detectedDocumentType: gemini.detectedDocumentType, relevanceConfidence: gemini.relevanceConfidence },
    };
  }
  const subtypeMatch =
    rule.acceptedSubtypes.length === 0 ||
    rule.acceptedSubtypes.some((sub) => normalizedDetected.includes(normalize(sub)));

  if (!gemini.matchesRequestedCategory || !subtypeMatch) {
    return {
      name: 'relevance',
      status: 'fail',
      score: 0,
      maxScore,
      message: `Uploaded document appears to be "${gemini.detectedDocumentType}", which is not accepted for "${rule.displayName}".`,
      remediation: `Please upload a valid ${rule.displayName} (accepted: ${rule.acceptedSubtypes.join(', ') || rule.displayName}).`,
      details: {
        detectedDocumentType: gemini.detectedDocumentType,
        relevanceConfidence: gemini.relevanceConfidence,
      },
    };
  }

  return {
    name: 'relevance',
    status: 'pass',
    score: maxScore,
    maxScore,
    message: `Document matches requested category (${gemini.detectedDocumentType}).`,
    details: {
      detectedDocumentType: gemini.detectedDocumentType,
      relevanceConfidence: gemini.relevanceConfidence,
    },
  };
}

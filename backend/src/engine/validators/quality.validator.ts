import { DynamicRule } from '../../types/rules.types';
import { CheckResult, CvOcrAnalysisResponse } from '../../types/verification.types';

/**
 * Evaluates deterministic OpenCV image quality metrics against dynamic rule thresholds.
 */
export function validateQuality(
  cvOcr: CvOcrAnalysisResponse,
  rule: DynamicRule
): CheckResult {
  const maxScore = rule.weights.quality;
  const { quality } = cvOcr;
  const t = rule.qualityThresholds;
  const failures: string[] = [];
  const warnings: string[] = [];

  if (!quality.isReadable) {
    failures.push('Document text is unreadable');
  }
  if (quality.blurScore < t.minBlurVariance) {
    if (quality.blurScore < t.minBlurVariance * 0.6) {
      failures.push('Image is severely blurry');
    } else {
      warnings.push('Image is slightly blurry');
    }
  }
  if (quality.brightness < t.minBrightness) {
    warnings.push('Image is too dark');
  } else if (quality.brightness > t.maxBrightness) {
    warnings.push('Image is overexposed / has glare');
  }
  if (quality.width < t.minWidthPx || quality.height < t.minHeightPx) {
    failures.push(`Resolution too low (${quality.width}x${quality.height}px)`);
  }
  if (quality.isCropped) {
    failures.push('Document edges appear cropped');
  }

  for (const issue of quality.issues) {
    if (!failures.includes(issue) && !warnings.includes(issue)) {
      warnings.push(issue);
    }
  }

  if (failures.length > 0) {
    return {
      name: 'quality',
      status: 'fail',
      score: Math.max(0, Math.round(maxScore * 0.2)),
      maxScore,
      message: failures.concat(warnings).join('; '),
      remediation:
        'Retake or rescan the document in bright, even lighting on a flat surface with all four corners visible.',
      details: { blurScore: quality.blurScore, brightness: quality.brightness, width: quality.width, height: quality.height },
    };
  }

  if (warnings.length > 0) {
    return {
      name: 'quality',
      status: 'warning',
      score: Math.round(maxScore * 0.7),
      maxScore,
      message: warnings.join('; '),
      remediation: 'Consider uploading a clearer, evenly lit image for faster verification.',
      details: { blurScore: quality.blurScore, brightness: quality.brightness },
    };
  }

  return {
    name: 'quality',
    status: 'pass',
    score: maxScore,
    maxScore,
    message: 'Image quality, lighting, resolution, and framing look good.',
    details: { blurScore: quality.blurScore, brightness: quality.brightness },
  };
}

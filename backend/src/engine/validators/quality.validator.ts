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
  const lowResolution = Math.max(quality.width, quality.height) < Math.max(t.minWidthPx, t.minHeightPx)
    || Math.min(quality.width, quality.height) < Math.min(t.minWidthPx, t.minHeightPx);
  const details = {
    blurScore: quality.blurScore, brightness: quality.brightness, contrast: quality.contrast,
    width: quality.width, height: quality.height,
    blur: quality.blurScore < t.minBlurVariance ? (quality.isReadable ? 'WARNING' : 'FAIL') : 'PASS',
    exposure: quality.brightness < t.minBrightness || quality.brightness > t.maxBrightness ? 'WARNING' : 'PASS',
    contrastCheck: (quality.isLowContrast ?? quality.issues.some(issue => /low contrast/i.test(issue))) ? 'FAIL' : 'PASS',
    resolution: lowResolution ? 'FAIL' : 'PASS',
    cropping: quality.isCropped ? 'FAIL' : 'PASS',
    instructions: quality.improvementTips,
  };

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
  if (lowResolution) {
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
      details,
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
      details,
    };
  }

  return {
    name: 'quality',
    status: 'pass',
    score: maxScore,
    maxScore,
    message: 'Image quality, lighting, resolution, and framing look good.',
    details,
  };
}

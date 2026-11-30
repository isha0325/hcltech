"""Non-AI OpenCV image quality detector (Subproblem 2: Blurry or Poor-Quality Documents)."""

from __future__ import annotations

from typing import Optional
import cv2
import numpy as np

from app.core.config import Settings
from app.schemas.analysis import QualityCheckResult, QualityThresholds


def evaluate_image_quality(
    image: np.ndarray,
    settings: Settings,
    overrides: Optional[QualityThresholds] = None,
) -> QualityCheckResult:
    """
    Evaluate image quality deterministically without AI using OpenCV.

    Checks:
    - Image resolution and dimensions
    - Blur via Laplacian variance
    - Brightness and contrast via grayscale histogram statistics
    - Cropped border / edge clipping heuristics
    """
    min_blur = _pick(overrides.min_blur_variance if overrides else None, settings.min_blur_variance)
    min_bright = _pick(overrides.min_brightness if overrides else None, settings.min_brightness)
    max_bright = _pick(overrides.max_brightness if overrides else None, settings.max_brightness)
    min_contrast = _pick(overrides.min_contrast if overrides else None, settings.min_contrast)
    min_w = _pick(overrides.min_width_px if overrides else None, settings.min_width_px)
    min_h = _pick(overrides.min_height_px if overrides else None, settings.min_height_px)

    height_px, width_px = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    # 1. Resolution & dimensions check (orientation-agnostic)
    long_side, short_side = max(width_px, height_px), min(width_px, height_px)
    req_long, req_short = max(min_w, min_h), min(min_w, min_h)
    is_low_resolution = long_side < req_long or short_side < req_short

    # 2. Blur check using Laplacian variance
    blur_variance = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    is_blurry = blur_variance < min_blur

    # 3. Brightness and contrast checks
    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))
    is_too_dark = brightness < min_bright
    is_too_bright = brightness > max_bright
    is_low_contrast = contrast < min_contrast

    # 4. Cropped border / edge clipping heuristic
    is_cropped_border = _detect_cropped_border(gray)

    issues: list[str] = []
    tips: list[str] = []

    if is_low_resolution:
        issues.append(f"Low resolution ({width_px}x{height_px} px; minimum {req_long}x{req_short} px).")
        tips.append("Upload a higher-resolution photo or scan (at least 600x400 px) without heavy compression.")
    if is_blurry:
        issues.append(f"Image is blurry (Laplacian variance {blur_variance:.1f} < {min_blur:.1f}).")
        tips.append("Hold the camera steady, tap to focus on the text, and retake the photo.")
    if is_too_dark:
        issues.append(f"Image is too dark (brightness {brightness:.1f} < {min_bright:.1f}).")
        tips.append("Move to a well-lit area or turn on even overhead lighting without casting shadows.")
    if is_too_bright:
        issues.append(f"Image is overexposed or has heavy glare (brightness {brightness:.1f} > {max_bright:.1f}).")
        tips.append("Avoid direct flash or harsh sunlight on glossy/laminated cards to prevent glare.")
    if is_low_contrast:
        issues.append(f"Low contrast between text and background (std dev {contrast:.1f} < {min_contrast:.1f}).")
        tips.append("Place the document on a dark, plain background so edges and text stand out clearly.")
    if is_cropped_border:
        issues.append("Document edges or corners appear cropped against the image border.")
        tips.append("Ensure all four corners of the document are visible with a small margin around the page.")

    score = _compute_quality_score(
        blur_variance=blur_variance,
        min_blur=min_blur,
        brightness=brightness,
        min_bright=min_bright,
        max_bright=max_bright,
        contrast=contrast,
        min_contrast=min_contrast,
        is_low_resolution=is_low_resolution,
        is_cropped_border=is_cropped_border,
    )

    # Bright paper can retain sharp, high-contrast text. Surface brightness as
    # a warning; washed-out scans still fail the contrast check.
    passed = not (is_low_resolution or is_blurry or is_too_dark or is_low_contrast)

    return QualityCheckResult(
        passed=passed,
        quality_score=round(score, 2),
        blur_variance=round(blur_variance, 2),
        is_blurry=is_blurry,
        brightness=round(brightness, 2),
        is_too_dark=is_too_dark,
        is_too_bright=is_too_bright,
        contrast=round(contrast, 2),
        is_low_contrast=is_low_contrast,
        width_px=width_px,
        height_px=height_px,
        is_low_resolution=is_low_resolution,
        is_cropped_border=is_cropped_border,
        issues=issues,
        improvement_tips=tips,
    )


def _detect_cropped_border(gray: np.ndarray) -> bool:
    """Detect if dense edge pixels touch multiple image borders (suggesting a cropped page)."""
    h, w = gray.shape[:2]
    edges = cv2.Canny(gray, 60, 180)
    margin = max(2, int(min(h, w) * 0.01))

    top_density = float(np.mean(edges[:margin, :] > 0))
    bottom_density = float(np.mean(edges[-margin:, :] > 0))
    left_density = float(np.mean(edges[:, :margin] > 0))
    right_density = float(np.mean(edges[:, -margin:] > 0))

    # If at least 2 borders have substantial edge activity right at the frame boundary
    clipped_sides = sum(d > 0.12 for d in (top_density, bottom_density, left_density, right_density))
    return clipped_sides >= 2


def _compute_quality_score(
    *,
    blur_variance: float,
    min_blur: float,
    brightness: float,
    min_bright: float,
    max_bright: float,
    contrast: float,
    min_contrast: float,
    is_low_resolution: bool,
    is_cropped_border: bool,
) -> float:
    """Compute a 0-100 deterministic quality score from OpenCV metrics."""
    blur_ratio = min(1.0, blur_variance / max(min_blur, 1.0))
    blur_pts = 35.0 * blur_ratio

    mid_bright = (min_bright + max_bright) / 2.0
    half_span = max((max_bright - min_bright) / 2.0, 1.0)
    bright_dist = abs(brightness - mid_bright) / half_span
    bright_pts = 20.0 * max(0.0, 1.0 - max(0.0, bright_dist - 0.5))

    contrast_pts = 20.0 * min(1.0, contrast / max(min_contrast * 1.5, 1.0))
    res_pts = 0.0 if is_low_resolution else 15.0
    crop_pts = 0.0 if is_cropped_border else 10.0

    return max(0.0, min(100.0, blur_pts + bright_pts + contrast_pts + res_pts + crop_pts))


def _pick(override: Optional[float | int], default: float | int) -> float | int:
    return override if override is not None else default

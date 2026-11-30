"""Non-AI tampering heuristics: Error Level Analysis (ELA) and perceptual/SHA-256 hashing."""

from __future__ import annotations

import hashlib
import cv2
import numpy as np

from app.schemas.analysis import TamperingResult


def analyze_tampering(image: np.ndarray, file_bytes: bytes) -> TamperingResult:
    """
    Detect potential digital alterations without AI.

    Computes:
    - Exact SHA-256 hash of uploaded file bytes
    - 64-bit difference hash (dHash) for near-duplicate detection
    - Error Level Analysis (ELA) residual score for localized JPEG recompression anomalies
    """
    file_sha256 = hashlib.sha256(file_bytes).hexdigest()
    perceptual_hash = _compute_dhash(image)
    ela_score, ela_spike_ratio = _compute_ela_metrics(image)

    flags: list[str] = []
    if ela_score > 18.0 and ela_spike_ratio > 0.025:
        flags.append(
            f"Localized compression anomaly detected (ELA score {ela_score:.2f}, spike ratio {ela_spike_ratio:.3f})."
        )

    return TamperingResult(
        is_suspicious=len(flags) > 0,
        ela_score=round(ela_score, 2),
        file_sha256=file_sha256,
        perceptual_hash=perceptual_hash,
        flags=flags,
    )


def _compute_ela_metrics(image: np.ndarray, jpeg_quality: int = 90) -> tuple[float, float]:
    """Compare original image against a re-saved JPEG copy to spot localized edits."""
    ok, encoded = cv2.imencode(".jpg", image, [int(cv2.IMWRITE_JPEG_QUALITY), jpeg_quality])
    if not ok:
        return 0.0, 0.0

    recompressed = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    if recompressed is None or recompressed.shape != image.shape:
        return 0.0, 0.0

    diff = cv2.absdiff(image, recompressed).astype(np.float32)
    gray_diff = np.mean(diff, axis=2)

    mean_error = float(np.mean(gray_diff))
    std_error = float(np.std(gray_diff))
    # Ratio of pixels with unusually high recompression residual (> mean + 4*std)
    threshold = mean_error + 4.0 * max(std_error, 1.0)
    spike_ratio = float(np.mean(gray_diff > threshold))
    ela_score = mean_error + std_error

    return ela_score, spike_ratio


def _compute_dhash(image: np.ndarray, hash_size: int = 8) -> str:
    """Compute a 64-bit difference hash (dHash) hex string for duplicate detection."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    resized = cv2.resize(gray, (hash_size + 1, hash_size), interpolation=cv2.INTER_AREA)
    diff = resized[:, 1:] > resized[:, :-1]
    bits = "".join("1" if val else "0" for val in diff.flatten())
    return f"{int(bits, 2):0{hash_size * hash_size // 4}x}"

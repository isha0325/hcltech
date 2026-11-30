"""Unit and API tests for the non-AI OpenCV quality, tampering, and FastAPI endpoints."""

from __future__ import annotations

import cv2
import numpy as np
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app
from app.services.image_quality import evaluate_image_quality
from app.services.tampering_detector import analyze_tampering

client = TestClient(app)


def _make_crisp_document_image(width: int = 900, height: int = 600) -> np.ndarray:
    """Create a synthetic high-contrast, sharp document-like image."""
    img = np.full((height, width, 3), 235, dtype=np.uint8)
    # Draw crisp dark text-like rectangles inside margins
    for y in range(80, 500, 60):
        cv2.putText(
            img,
            "GOVERNMENT OF INDIA - SAMPLE DOCUMENT 1234",
            (60, y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.9,
            (20, 20, 20),
            2,
            cv2.LINE_AA,
        )
    return img


def _encode_png(image: np.ndarray) -> bytes:
    ok, buf = cv2.imencode(".png", image)
    assert ok
    return buf.tobytes()


def test_health_endpoint() -> None:
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_quality_rejects_blurry_image() -> None:
    settings = get_settings()
    crisp = _make_crisp_document_image()
    blurry = cv2.GaussianBlur(crisp, (31, 31), 10.0)

    result = evaluate_image_quality(blurry, settings)
    assert result.is_blurry is True
    assert result.passed is False
    assert any("blurry" in issue.lower() for issue in result.issues)


def test_quality_rejects_dark_and_low_res_image() -> None:
    settings = get_settings()
    dark_small = np.full((200, 300, 3), 15, dtype=np.uint8)

    result = evaluate_image_quality(dark_small, settings)
    assert result.is_low_resolution is True
    assert result.is_too_dark is True
    assert result.passed is False


def test_quality_passes_crisp_image() -> None:
    settings = get_settings()
    crisp = _make_crisp_document_image()

    result = evaluate_image_quality(crisp, settings)
    assert result.passed is True
    assert result.is_blurry is False
    assert result.is_low_resolution is False
    assert result.quality_score >= 70.0


def test_tampering_detector_outputs_hashes() -> None:
    crisp = _make_crisp_document_image()
    raw_bytes = _encode_png(crisp)

    result = analyze_tampering(crisp, raw_bytes)
    assert len(result.file_sha256) == 64
    assert len(result.perceptual_hash) == 16
    assert result.ela_score >= 0.0


def test_analyze_endpoint_hard_fails_blurry_upload() -> None:
    crisp = _make_crisp_document_image()
    blurry = cv2.GaussianBlur(crisp, (31, 31), 10.0)
    png_bytes = _encode_png(blurry)

    resp = client.post(
        "/api/v1/analyze",
        files={"file": ("blurry.png", png_bytes, "image/png")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["hard_fail_quality"] is True
    assert body["quality"]["is_blurry"] is True
    assert body["ocr"] is None


def test_backend_compatible_analyze_endpoint() -> None:
    crisp = _make_crisp_document_image()
    blurry = cv2.GaussianBlur(crisp, (31, 31), 10.0)
    png_bytes = _encode_png(blurry)

    resp = client.post(
        "/api/analyze",
        files={"file": ("blurry.png", png_bytes, "image/png")},
        data={"thresholds": '{"minBlurVariance": 100, "minBrightness": 55, "maxBrightness": 215}'},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["quality"]["isReadable"] is False
    assert body["pageCount"] == 1
    assert len(body["quality"]["issues"]) >= 1

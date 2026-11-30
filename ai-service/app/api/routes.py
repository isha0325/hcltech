"""FastAPI endpoints for document quality, OCR, and tampering analysis."""

from __future__ import annotations

import json
import time
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.schemas.analysis import (
    BackendCvOcrAnalysisResponse,
    BackendOcrExtraction,
    BackendQualityMetrics,
    BackendTamperingSignals,
    DocumentAnalysisResponse,
    QualityThresholds,
    RuleValidationRequest,
    RuleValidationResult,
)
from app.services.image_quality import evaluate_image_quality
from app.services.ocr_extractor import extract_ocr_and_patterns
from app.services.preprocessor import decode_document_bytes
from app.services.rule_validator import validate_document_rules
from app.services.tampering_detector import analyze_tampering

router = APIRouter()

_ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "application/pdf"}


@router.get("/health", tags=["Health"])
def health_check(settings: Settings = Depends(get_settings)) -> dict[str, str]:
    """Liveness check endpoint."""
    return {"status": "ok", "service": settings.app_name}


@router.post("/api/v1/analyze", response_model=DocumentAnalysisResponse, tags=["Analysis"])
async def analyze_document(
    file: UploadFile = File(...),
    thresholds_json: Optional[str] = Form(default=None),
    settings: Settings = Depends(get_settings),
) -> DocumentAnalysisResponse:
    """
    Analyze an uploaded JPEG, PNG, or PDF document.

    1. Runs non-AI OpenCV image quality checks first (blur, brightness, contrast, resolution, crop).
    2. Short-circuits on hard quality failures so downstream AI is not invoked on unreadable files.
    3. Runs deterministic Tesseract OCR + regex extraction and non-AI tampering heuristics.
    """
    start = time.perf_counter()

    content_type = (file.content_type or "").lower().strip()
    if content_type and content_type not in _ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported media type '{content_type}'. Allowed: JPEG, PNG, PDF.",
        )

    file_bytes = await file.read()
    max_bytes = settings.max_file_size_mb * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.max_file_size_mb} MB.",
        )

    overrides = _parse_thresholds(thresholds_json)

    try:
        loaded = decode_document_bytes(
            file_bytes=file_bytes,
            content_type=content_type,
            max_pages=settings.max_pdf_pages,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    # Evaluate quality across decoded pages and surface the weakest page result
    page_qualities = [evaluate_image_quality(page, settings, overrides) for page in loaded.pages]
    quality = min(page_qualities, key=lambda q: q.quality_score)

    hard_fail_quality = not quality.passed
    if hard_fail_quality:
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        return DocumentAnalysisResponse(
            page_count=loaded.total_page_count,
            processing_time_ms=round(elapsed_ms, 2),
            quality=quality,
            ocr=None,
            tampering=None,
            hard_fail_quality=True,
        )

    ocr_result = extract_ocr_and_patterns(loaded.pages, settings)
    tampering_result = analyze_tampering(loaded.pages[0], file_bytes)

    elapsed_ms = (time.perf_counter() - start) * 1000.0
    return DocumentAnalysisResponse(
        page_count=loaded.total_page_count,
        processing_time_ms=round(elapsed_ms, 2),
        quality=quality,
        ocr=ocr_result,
        tampering=tampering_result,
        hard_fail_quality=False,
    )


@router.post("/api/v1/validate-rules", response_model=RuleValidationResult, tags=["Validation"])
def validate_rules_endpoint(payload: RuleValidationRequest) -> RuleValidationResult:
    """
    Non-AI rule-based validation for Subproblem 3 (missing fields and expired dates).
    """
    return validate_document_rules(payload)


@router.post("/api/analyze", response_model=BackendCvOcrAnalysisResponse, tags=["Backend Integration"])
async def analyze_for_backend(
    file: UploadFile = File(...),
    thresholds: Optional[str] = Form(default=None),
    settings: Settings = Depends(get_settings),
) -> BackendCvOcrAnalysisResponse:
    """
    Backend-compatible endpoint matching backend/src/services/cv-ocr-client.service.ts.
    Accepts `thresholds` JSON with camelCase keys and returns CvOcrAnalysisResponse.
    """
    content_type = (file.content_type or "").lower().strip()
    if content_type and content_type not in _ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported media type '{content_type}'. Allowed: JPEG, PNG, PDF.",
        )

    file_bytes = await file.read()
    max_bytes = settings.max_file_size_mb * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.max_file_size_mb} MB.",
        )

    overrides = _parse_backend_thresholds(thresholds)

    try:
        loaded = decode_document_bytes(
            file_bytes=file_bytes,
            content_type=content_type,
            max_pages=settings.max_pdf_pages,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    page_qualities = [evaluate_image_quality(page, settings, overrides) for page in loaded.pages]
    quality = min(page_qualities, key=lambda q: q.quality_score)

    if quality.passed:
        ocr_res = extract_ocr_and_patterns(loaded.pages, settings)
        tamp_res = analyze_tampering(loaded.pages[0], file_bytes)
        detected_ids = (
            ocr_res.extracted_patterns.pan_numbers
            + ocr_res.extracted_patterns.aadhaar_numbers
            + ocr_res.extracted_patterns.passport_numbers
        )
        ocr_payload = BackendOcrExtraction(
            rawText=ocr_res.raw_text,
            confidence=ocr_res.mean_confidence,
            extractedDates=ocr_res.extracted_patterns.dates_found,
            detectedIds=detected_ids,
            wordCount=ocr_res.word_count,
        )
        tampering_payload = BackendTamperingSignals(
            isSuspicious=tamp_res.is_suspicious,
            elaScore=tamp_res.ela_score,
            fontInconsistencyScore=0.0,
            duplicateDetected=False,
            reasons=tamp_res.flags,
        )
    else:
        ocr_payload = BackendOcrExtraction(
            rawText="",
            confidence=0.0,
            extractedDates=[],
            detectedIds=[],
            wordCount=0,
        )
        tampering_payload = BackendTamperingSignals(
            isSuspicious=False,
            elaScore=0.0,
            fontInconsistencyScore=0.0,
            duplicateDetected=False,
            reasons=[],
        )

    return BackendCvOcrAnalysisResponse(
        quality=BackendQualityMetrics(
            blurScore=quality.blur_variance,
            brightness=quality.brightness,
            contrast=quality.contrast,
            width=quality.width_px,
            height=quality.height_px,
            isCropped=quality.is_cropped_border,
            isReadable=quality.passed,
            issues=quality.issues,
            improvementTips=quality.improvement_tips,
            isLowContrast=quality.is_low_contrast,
        ),
        ocr=ocr_payload,
        tampering=tampering_payload,
        pageCount=loaded.total_page_count,
    )


def _parse_backend_thresholds(thresholds_json: Optional[str]) -> Optional[QualityThresholds]:
    """Map camelCase backend QualityThresholds JSON to internal QualityThresholds."""
    if not thresholds_json or not thresholds_json.strip():
        return None
    try:
        raw = json.loads(thresholds_json)
        return QualityThresholds(
            min_blur_variance=raw.get("minBlurVariance"),
            min_brightness=raw.get("minBrightness"),
            max_brightness=raw.get("maxBrightness"),
            min_width_px=raw.get("minWidthPx"),
            min_height_px=raw.get("minHeightPx"),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid thresholds payload: {exc}",
        ) from exc


def _parse_thresholds(thresholds_json: Optional[str]) -> Optional[QualityThresholds]:
    """Parse optional JSON string of Dynamic Rule quality thresholds."""
    if not thresholds_json or not thresholds_json.strip():
        return None
    try:
        payload = json.loads(thresholds_json)
        return QualityThresholds.model_validate(payload)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid thresholds_json payload: {exc}",
        ) from exc

"""Pydantic schemas for image quality, OCR, and tampering analysis."""

from typing import Optional
from pydantic import BaseModel, Field


class QualityThresholds(BaseModel):
    """Optional per-category quality thresholds from Dynamic Rules."""

    min_blur_variance: Optional[float] = Field(default=None, ge=0)
    min_brightness: Optional[float] = Field(default=None, ge=0, le=255)
    max_brightness: Optional[float] = Field(default=None, ge=0, le=255)
    min_contrast: Optional[float] = Field(default=None, ge=0)
    min_width_px: Optional[int] = Field(default=None, ge=1)
    min_height_px: Optional[int] = Field(default=None, ge=1)


class QualityCheckResult(BaseModel):
    """Non-AI OpenCV image quality metrics and actionable feedback."""

    passed: bool
    quality_score: float = Field(ge=0.0, le=100.0)
    blur_variance: float
    is_blurry: bool
    brightness: float
    is_too_dark: bool
    is_too_bright: bool
    contrast: float
    is_low_contrast: bool
    width_px: int
    height_px: int
    is_low_resolution: bool
    is_cropped_border: bool
    issues: list[str] = Field(default_factory=list)
    improvement_tips: list[str] = Field(default_factory=list)


class ExtractedDatesAndIds(BaseModel):
    """Deterministic regex-extracted dates and ID patterns from OCR text."""

    dates_found: list[str] = Field(default_factory=list)
    pan_numbers: list[str] = Field(default_factory=list)
    aadhaar_numbers: list[str] = Field(default_factory=list)
    passport_numbers: list[str] = Field(default_factory=list)


class OcrResult(BaseModel):
    """Deterministic Tesseract OCR output."""

    raw_text: str
    word_count: int
    mean_confidence: float = Field(ge=0.0, le=100.0)
    extracted_patterns: ExtractedDatesAndIds = Field(default_factory=ExtractedDatesAndIds)


class TamperingResult(BaseModel):
    """Non-AI tampering and duplicate-hash heuristics."""

    is_suspicious: bool
    ela_score: float = Field(ge=0.0)
    file_sha256: str
    perceptual_hash: str
    flags: list[str] = Field(default_factory=list)


class DocumentAnalysisResponse(BaseModel):
    """Full response returned by POST /api/v1/analyze."""

    page_count: int
    processing_time_ms: float
    quality: QualityCheckResult
    ocr: Optional[OcrResult] = None
    tampering: Optional[TamperingResult] = None
    hard_fail_quality: bool = Field(
        description="True when image is unreadable; backend should reject without calling Gemini Vision."
    )


class RuleValidationRequest(BaseModel):
    """Request payload for non-AI rule-based field and date validation (Subproblem 3)."""

    required_fields: list[str] = Field(default_factory=list)
    extracted_fields: dict[str, Optional[str]] = Field(default_factory=dict)
    issue_date: Optional[str] = None
    expiry_date: Optional[str] = None
    max_age_days: Optional[int] = Field(default=None, ge=1)


class RuleValidationResult(BaseModel):
    """Deterministic validation result for mandatory fields and document dates."""

    passed: bool
    missing_fields: list[str] = Field(default_factory=list)
    invalid_dates: list[str] = Field(default_factory=list)
    is_expired: bool = False
    is_too_old: bool = False
    issues: list[str] = Field(default_factory=list)
    improvement_tips: list[str] = Field(default_factory=list)


class BackendQualityMetrics(BaseModel):
    """CamelCase image quality schema matching backend/src/types/verification.types.ts."""

    blurScore: float
    brightness: float
    contrast: float
    width: int
    height: int
    isCropped: bool
    isReadable: bool
    isLowContrast: bool
    improvementTips: list[str] = Field(default_factory=list)
    issues: list[str] = Field(default_factory=list)


class BackendOcrExtraction(BaseModel):
    """CamelCase OCR schema matching backend/src/types/verification.types.ts."""

    rawText: str
    confidence: float
    extractedDates: list[str] = Field(default_factory=list)
    detectedIds: list[str] = Field(default_factory=list)
    wordCount: int


class BackendTamperingSignals(BaseModel):
    """CamelCase tampering schema matching backend/src/types/verification.types.ts."""

    isSuspicious: bool
    elaScore: float
    fontInconsistencyScore: float
    duplicateDetected: bool
    reasons: list[str] = Field(default_factory=list)


class BackendCvOcrAnalysisResponse(BaseModel):
    """CamelCase response schema matching CvOcrAnalysisResponse in backend."""

    quality: BackendQualityMetrics
    ocr: BackendOcrExtraction
    tampering: BackendTamperingSignals
    pageCount: int

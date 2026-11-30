"""Deterministic Tesseract OCR and regex pattern extraction (without AI)."""

from __future__ import annotations

import os
import re
import shutil
import numpy as np
import pytesseract
from pytesseract import Output

from app.core.config import Settings
from app.schemas.analysis import ExtractedDatesAndIds, OcrResult
from app.services.preprocessor import preprocess_for_ocr

# Deterministic regex patterns for Indian & standard onboarding documents
_DATE_PATTERN = re.compile(
    r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}|"
    r"\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b",
    re.IGNORECASE,
)
_PAN_PATTERN = re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b")
_AADHAAR_PATTERN = re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b")
_PASSPORT_PATTERN = re.compile(r"\b[A-Z][0-9]{7}\b")


def extract_ocr_and_patterns(pages: list[np.ndarray], settings: Settings) -> OcrResult:
    """Run Tesseract OCR across decoded pages and extract dates/IDs using regex."""
    cmd = settings.tesseract_cmd or "tesseract"
    if cmd == "tesseract" and not shutil.which("tesseract"):
        win_default = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
        if os.path.exists(win_default):
            cmd = win_default
    pytesseract.pytesseract.tesseract_cmd = cmd

    all_text_parts: list[str] = []
    confidences: list[float] = []
    word_count = 0

    for page_img in pages:
        processed = preprocess_for_ocr(page_img)
        data = pytesseract.image_to_data(
            processed,
            lang=settings.ocr_lang,
            output_type=Output.DICT,
        )

        page_words: list[str] = []
        for text_val, conf_val in zip(data.get("text", []), data.get("conf", [])):
            cleaned = (text_val or "").strip()
            if not cleaned:
                continue
            page_words.append(cleaned)
            try:
                conf = float(conf_val)
                if conf >= 0:
                    confidences.append(conf)
            except (TypeError, ValueError):
                continue

        word_count += len(page_words)
        page_text = pytesseract.image_to_string(processed, lang=settings.ocr_lang).strip()
        if page_text:
            all_text_parts.append(page_text)

    combined_text = "\n\n".join(all_text_parts)
    mean_confidence = sum(confidences) / len(confidences) if confidences else 0.0

    patterns = ExtractedDatesAndIds(
        dates_found=_unique_matches(_DATE_PATTERN, combined_text),
        pan_numbers=_unique_matches(_PAN_PATTERN, combined_text.upper()),
        aadhaar_numbers=_unique_matches(_AADHAAR_PATTERN, combined_text),
        passport_numbers=_unique_matches(_PASSPORT_PATTERN, combined_text.upper()),
    )

    return OcrResult(
        raw_text=combined_text,
        word_count=word_count,
        mean_confidence=round(mean_confidence, 2),
        extracted_patterns=patterns,
    )


def _unique_matches(pattern: re.Pattern[str], text: str) -> list[str]:
    """Return deduplicated regex matches preserving first-seen order."""
    seen: set[str] = set()
    results: list[str] = []
    for match in pattern.findall(text):
        normalized = " ".join(match.split())
        if normalized not in seen:
            seen.add(normalized)
            results.append(normalized)
    return results

"""Image and PDF decoding plus deterministic preprocessing for OCR."""

from __future__ import annotations

import io
from dataclasses import dataclass
import cv2
import numpy as np
import pypdfium2 as pdfium
from PIL import Image, ImageOps


@dataclass
class LoadedDocument:
    """Container for decoded document pages as OpenCV BGR arrays."""

    pages: list[np.ndarray]
    total_page_count: int


def decode_document_bytes(
    file_bytes: bytes,
    content_type: str,
    max_pages: int = 10,
) -> LoadedDocument:
    """Decode JPEG, PNG, or PDF bytes into a list of OpenCV BGR images."""
    if not file_bytes:
        raise ValueError("Uploaded file is empty.")

    normalized_type = (content_type or "").lower().strip()
    if normalized_type == "application/pdf" or file_bytes.startswith(b"%PDF"):
        return _render_pdf_pages(file_bytes, max_pages=max_pages)

    image = _decode_raster_image(file_bytes)
    return LoadedDocument(pages=[image], total_page_count=1)


def _decode_raster_image(file_bytes: bytes) -> np.ndarray:
    """Decode raster image bytes while respecting EXIF orientation."""
    try:
        pil_img = Image.open(io.BytesIO(file_bytes))
        pil_img = ImageOps.exif_transpose(pil_img)
        rgb = pil_img.convert("RGB")
        return cv2.cvtColor(np.array(rgb), cv2.COLOR_RGB2BGR)
    except Exception as exc:
        raise ValueError(f"Unsupported or corrupted image file: {exc}") from exc


def _render_pdf_pages(file_bytes: bytes, max_pages: int) -> LoadedDocument:
    """Render PDF pages to BGR images using pypdfium2."""
    try:
        pdf = pdfium.PdfDocument(file_bytes)
    except Exception as exc:
        raise ValueError(f"Unable to parse PDF file: {exc}") from exc

    total_pages = len(pdf)
    if total_pages == 0:
        raise ValueError("PDF document contains zero pages.")

    pages: list[np.ndarray] = []
    scale = 200 / 72.0  # Render at ~200 DPI for crisp OCR and quality checks
    for page_index in range(min(total_pages, max_pages)):
        page = pdf[page_index]
        bitmap = page.render(scale=scale)
        pil_img = bitmap.to_pil().convert("RGB")
        bgr = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
        pages.append(bgr)

    return LoadedDocument(pages=pages, total_page_count=total_pages)


def preprocess_for_ocr(image: np.ndarray) -> np.ndarray:
    """Prepare a BGR document image for Tesseract OCR (grayscale, denoise, deskew)."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    denoised = cv2.fastNlMeansDenoising(gray, h=8, templateWindowSize=7, searchWindowSize=21)
    deskewed = _deskew_gray(denoised)
    return deskewed


def _deskew_gray(gray: np.ndarray) -> np.ndarray:
    """Correct small skew angles (< 15 degrees) using minAreaRect on foreground pixels."""
    inverted = cv2.bitwise_not(gray)
    _, thresh = cv2.threshold(inverted, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) < 50:
        return gray

    angle = cv2.minAreaRect(coords)[-1]
    if angle < -45:
        angle = -(90 + angle)
    else:
        angle = -angle

    # Ignore negligible or extreme angles to avoid rotating valid layouts sideways
    if abs(angle) < 0.5 or abs(angle) > 15.0:
        return gray

    height, width = gray.shape[:2]
    center = (width // 2, height // 2)
    matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
    return cv2.warpAffine(
        gray,
        matrix,
        (width, height),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REPLICATE,
    )

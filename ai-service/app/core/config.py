"""Application settings loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration for the Python OpenCV + Tesseract microservice."""

    app_name: str = "Document Quality Guardian AI Service"
    app_env: str = "development"
    port: int = 8000
    log_level: str = "INFO"

    # Tesseract OCR settings
    tesseract_cmd: str = "tesseract"
    ocr_lang: str = "eng"

    # Default non-AI OpenCV image quality thresholds
    min_blur_variance: float = 100.0
    min_brightness: float = 55.0
    max_brightness: float = 215.0
    min_contrast: float = 30.0
    min_width_px: int = 600
    min_height_px: int = 400

    # Input limits matching Stage 2 design
    max_pdf_pages: int = 10
    max_file_size_mb: int = 10

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()

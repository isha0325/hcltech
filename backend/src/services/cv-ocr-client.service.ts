import axios from 'axios';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';
import { QualityThresholds } from '../types/rules.types';
import { CvOcrAnalysisResponse } from '../types/verification.types';

/**
 * Sends a document buffer and dynamic quality thresholds to the Python OpenCV + Tesseract microservice.
 */
export async function analyzeWithCvOcr(
  fileBuffer: Buffer,
  filename: string,
  mimeType: string,
  thresholds: QualityThresholds
): Promise<CvOcrAnalysisResponse> {
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(fileBuffer)], { type: mimeType });
  formData.append('file', blob, filename);
  formData.append('thresholds', JSON.stringify(thresholds));

  try {
    const response = await axios.post<CvOcrAnalysisResponse>(
      `${env.AI_SERVICE_URL}/api/analyze`,
      formData,
      {
        timeout: env.AI_SERVICE_TIMEOUT_MS,
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? 502;
      const detail =
        (error.response?.data as { detail?: string } | undefined)?.detail ?? error.message;
      throw new AppError(
        status >= 500 ? 502 : status,
        'AI_SERVICE_ERROR',
        `CV/OCR analysis service failed: ${detail}`
      );
    }
    throw new AppError(502, 'AI_SERVICE_ERROR', 'Unexpected error calling CV/OCR service');
  }
}

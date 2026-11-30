import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { env } from './env';
import { AppError } from '../middleware/error.middleware';

let genAI: GoogleGenerativeAI | null = null;

/**
 * Returns a configured Gemini GenerativeModel instance for multimodal document analysis.
 */
export function getGeminiModel(): GenerativeModel {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      503,
      'GEMINI_NOT_CONFIGURED',
      'GEMINI_API_KEY is missing in environment configuration'
    );
  }

  if (!genAI) {
    genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  }

  return genAI.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });
}

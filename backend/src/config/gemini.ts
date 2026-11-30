import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";

export const GEMINI_MODEL_NAME =
  process.env.GEMINI_MODEL_NAME || process.env.GEMINI_MODEL || "gemini-2.5-flash";

let genAIClient: GoogleGenerativeAI | null = null;

/**
 * Return a lazily initialized Gemini client using GEMINI_API_KEY from environment.
 */
export function getGeminiClient(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }

  if (!genAIClient) {
    genAIClient = new GoogleGenerativeAI(apiKey);
  }

  return genAIClient;
}

/**
 * Return a configured Gemini Vision GenerativeModel instance with JSON output enabled.
 */
export function getGeminiVisionModel(): GenerativeModel {
  const client = getGeminiClient();
  return client.getGenerativeModel({
    model: GEMINI_MODEL_NAME,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });
}

import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();
const optionalKey = z.preprocess(value => value === '' ? undefined : value, z.string().min(1).optional());

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_BUCKET: z.string().default('onboarding-documents'),

  CLERK_PUBLISHABLE_KEY: z.string().min(1).optional(),
  CLERK_SECRET_KEY: z.string().min(1).optional(),

  GEMINI_API_KEY: optionalKey,
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),

  GROQ_API_KEY: optionalKey,
  GROQ_MODEL: z.string().default('qwen/qwen3.8-27b'),

  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

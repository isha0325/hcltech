import crypto from 'crypto';
import path from 'path';
import { getSupabaseClient } from '../config/supabase';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

export interface StoredFileResult {
  storagePath: string;
  fileHash: string;
}

/**
 * Computes a SHA-256 hash and uploads the document buffer to the private Supabase Storage bucket.
 */
export async function uploadDocumentToStorage(
  fileBuffer: Buffer,
  mimeType: string,
  userId: string,
  sessionId: string,
  originalName: string
): Promise<StoredFileResult> {
  const supabase = getSupabaseClient();
  const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

  const ext = path.extname(originalName).replace(/[^a-zA-Z0-9.]/g, '') || '.bin';
  const baseName = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
  const storagePath = `${userId}/${sessionId}/${Date.now()}-${baseName}${ext}`;

  const { error } = await supabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    throw new AppError(500, 'STORAGE_UPLOAD_FAILED', `Failed to store document: ${error.message}`);
  }

  return { storagePath, fileHash };
}

/**
 * Generates a short-lived signed URL for viewing a private document.
 */
export async function getSignedDocumentUrl(
  storagePath: string,
  expiresInSeconds = 120
): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new AppError(
      500,
      'SIGNED_URL_FAILED',
      `Failed to generate signed URL: ${error?.message ?? 'Unknown error'}`
    );
  }

  return data.signedUrl;
}

/**
 * Deletes a document from Supabase Storage (used for rollback or user deletion).
 */
export async function deleteDocumentFromStorage(storagePath: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .remove([storagePath]);

  if (error) {
    throw new AppError(500, 'STORAGE_DELETE_FAILED', `Failed to delete document: ${error.message}`);
  }
}

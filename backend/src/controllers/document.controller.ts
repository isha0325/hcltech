import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import { getSignedDocumentUrl } from '../services/storage.service';
import { verifyUploadedDocument } from '../services/verification-engine.service';

const uploadBodySchema = z.object({
  sessionId: z.string().uuid('sessionId must be a valid UUID'),
  category: z.string().min(1, 'category is required').max(64),
});

export async function createOnboardingSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('onboarding_sessions')
      .insert({ user_id: userId, status: 'in_progress' })
      .select('id, user_id, status, created_at')
      .single();

    if (error || !data) {
      throw new AppError(500, 'SESSION_CREATE_FAILED', `Failed to create session: ${error?.message}`);
    }

    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function uploadAndVerifyDocument(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(400, 'FILE_REQUIRED', 'Document file is required');
    }

    const parsed = uploadBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid upload parameters', parsed.error.flatten());
    }

    const report = await verifyUploadedDocument({
      userId: req.user!.userId,
      sessionId: parsed.data.sessionId,
      category: parsed.data.category,
      fileBuffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    res.status(201).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

export async function listSessionDocuments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sessionId } = req.params;
    const supabase = getSupabaseClient();
    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';

    const { data: session, error: sessionErr } = await supabase
      .from('onboarding_sessions')
      .select('id, user_id, status')
      .eq('id', sessionId)
      .maybeSingle();

    if (sessionErr || !session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Onboarding session not found');
    }

    if (!isAdmin && session.user_id !== req.user!.userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this session');
    }

    const { data: docs, error } = await supabase
      .from('documents')
      .select('id, category, original_filename, mime_type, page_count, created_at, verification_results(readiness_score, status, evaluated_at)')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(500, 'DOCUMENTS_FETCH_FAILED', `Failed to list documents: ${error.message}`);
    }

    res.status(200).json({ success: true, data: { session, documents: docs ?? [] } });
  } catch (err) {
    next(err);
  }
}

export async function getDocumentPreviewUrl(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const supabase = getSupabaseClient();
    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';

    const { data: doc, error } = await supabase
      .from('documents')
      .select('id, user_id, storage_path')
      .eq('id', id)
      .maybeSingle();

    if (error || !doc) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found');
    }

    if (!isAdmin && doc.user_id !== req.user!.userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this document');
    }

    const signedUrl = await getSignedDocumentUrl(String(doc.storage_path), 120);
    res.status(200).json({ success: true, data: { signedUrl, expiresInSeconds: 120 } });
  } catch (err) {
    next(err);
  }
}

import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import { formatVerificationForFrontend } from '../services/frontend-mapper.service';
import { getSignedDocumentUrl } from '../services/storage.service';
import {
  getVerificationReportByDocumentId,
  verifyUploadedDocument,
} from '../services/verification-engine.service';

const uploadBodySchema = z.object({
  sessionId: z.string().uuid('sessionId must be a valid UUID').optional(),
  category: z.string().min(1).max(64).optional(),
  documentCategory: z.string().min(1).max(64).optional(),
});

async function getOrCreateActiveSession(userId: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data: existing } = await supabase
    .from('onboarding_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing?.id) {
    return String(existing.id);
  }

  const { data: created, error } = await supabase
    .from('onboarding_sessions')
    .insert({ user_id: userId, status: 'in_progress' })
    .select('id')
    .single();

  if (error || !created) {
    throw new AppError(500, 'SESSION_CREATE_FAILED', `Failed to create session: ${error?.message}`);
  }
  return String(created.id);
}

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

    const category = parsed.data.category ?? parsed.data.documentCategory;
    if (!category) {
      throw new AppError(400, 'VALIDATION_ERROR', 'category or documentCategory is required');
    }

    const sessionId = parsed.data.sessionId ?? (await getOrCreateActiveSession(req.user!.userId));
    if (parsed.data.sessionId) {
      const { data, error } = await getSupabaseClient().from('onboarding_sessions').select('id')
        .eq('id', sessionId).eq('user_id', req.user!.userId).maybeSingle();
      if (error) throw new AppError(500, 'SESSION_FETCH_FAILED', 'Unable to verify session ownership');
      if (!data) throw new AppError(404, 'SESSION_NOT_FOUND', 'Onboarding session not found');
    }

    const report = await verifyUploadedDocument({
      userId: req.user!.userId,
      sessionId,
      category,
      fileBuffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    res.status(201).json({
      success: true,
      documentId: report.documentId,
      fileName: req.file.originalname,
      category: report.category,
      message: 'Document uploaded and verified.',
      data: report,
    });
  } catch (err) {
    next(err);
  }
}

export async function listUserDocuments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('documents')
      .select(
        'id, session_id, category, original_filename, mime_type, page_count, created_at, verification_results(readiness_score, status, evaluated_at)'
      )
      .eq('user_id', req.user!.userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(500, 'DOCUMENTS_FETCH_FAILED', `Failed to list documents: ${error.message}`);
    }

    const documents = (data ?? []).map((doc: Record<string, unknown>) => {
      const results = Array.isArray(doc.verification_results)
        ? (doc.verification_results as Array<Record<string, unknown>>)
        : [];
      const latest = results[0];
      return {
        id: String(doc.id),
        sessionId: String(doc.session_id),
        fileName: String(doc.original_filename),
        category: String(doc.category),
        uploadedAt: String(doc.created_at),
        readinessScore: latest ? Number(latest.readiness_score) : undefined,
        status: latest ? String(latest.status).toUpperCase() : 'PENDING',
      };
    });

    res.status(200).json({ success: true, documents, data: documents });
  } catch (err) {
    next(err);
  }
}

export async function getDocumentVerificationForFrontend(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const documentId = String(req.params.documentId);
    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';

    const report = await getVerificationReportByDocumentId(
      documentId,
      req.user!.userId,
      isAdmin
    );

    const supabase = getSupabaseClient();
    const { data: doc } = await supabase
      .from('documents')
      .select('original_filename')
      .eq('id', documentId)
      .maybeSingle();

    const formatted = formatVerificationForFrontend(
      report,
      doc?.original_filename ? String(doc.original_filename) : 'Uploaded Document'
    );

    res.status(200).json({ success: true, result: formatted, ...formatted });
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
      .select(
        'id, category, original_filename, mime_type, page_count, created_at, verification_results(readiness_score, status, evaluated_at)'
      )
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

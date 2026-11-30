import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';

const reviewDecisionSchema = z.object({
  decision: z.enum(['approve', 'reject', 'request_reupload']),
  reason: z.string().min(3, 'Review reason is required').max(1000),
});

export async function getReviewQueue(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('verification_results')
      .select(
        'id, document_id, session_id, readiness_score, status, checks, extracted_fields, correction_guidance, evaluated_at, documents!inner(category, original_filename, user_id, created_at)'
      )
      .eq('status', 'review')
      .order('evaluated_at', { ascending: true });

    if (error) {
      throw new AppError(500, 'REVIEW_QUEUE_FETCH_FAILED', `Failed to load review queue: ${error.message}`);
    }

    res.status(200).json({ success: true, data: data ?? [] });
  } catch (err) {
    next(err);
  }
}

export async function submitReviewDecision(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { documentId } = req.params;
    const parsed = reviewDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review decision', parsed.error.flatten());
    }

    const supabase = getSupabaseClient();
    const newStatus = parsed.data.decision === 'approve' ? 'accepted' : 'rejected';

    const { error: updateErr } = await supabase
      .from('verification_results')
      .update({ status: newStatus })
      .eq('document_id', documentId);

    if (updateErr) {
      throw new AppError(500, 'REVIEW_UPDATE_FAILED', `Failed to update status: ${updateErr.message}`);
    }

    const { data: reviewLog, error: logErr } = await supabase
      .from('manual_reviews')
      .insert({
        document_id: documentId,
        reviewer_id: req.user!.userId,
        decision: parsed.data.decision,
        reason: parsed.data.reason,
        reviewed_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (logErr) {
      throw new AppError(500, 'REVIEW_LOG_FAILED', `Failed to log review: ${logErr.message}`);
    }

    res.status(200).json({
      success: true,
      data: {
        documentId,
        status: newStatus,
        review: reviewLog,
      },
    });
  } catch (err) {
    next(err);
  }
}

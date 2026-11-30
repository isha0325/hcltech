import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';

const reviewDecisionSchema = z.object({
  decision: z.enum(['approve', 'reject', 'request_reupload']).optional(),
  action: z.enum(['APPROVE', 'REJECT', 'REQUEST_REUPLOAD']).optional(),
  reason: z.string().min(1).max(1000).optional(),
  notes: z.string().min(1).max(1000).optional(),
});

export async function getDashboardStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { data: docs, error } = await supabase
      .from('documents')
      .select(
        'id, category, original_filename, mime_type, created_at, verification_results(readiness_score, status, evaluated_at)'
      )
      .eq('user_id', req.user!.userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(500, 'STATS_FETCH_FAILED', `Failed to load stats: ${error.message}`);
    }

    const rows = docs ?? [];
    let acceptedCount = 0;
    let reviewCount = 0;
    let rejectedCount = 0;
    const completedCategories = new Set<string>();

    const activity = rows.map((doc: Record<string, unknown>) => {
      const results = Array.isArray(doc.verification_results)
        ? (doc.verification_results as Array<Record<string, unknown>>)
        : [];
      const latest = results[0];
      const rawStatus = latest ? String(latest.status).toLowerCase() : 'pending';
      const upperStatus =
        rawStatus === 'accepted'
          ? 'ACCEPTED'
          : rawStatus === 'review'
            ? 'REVIEW'
            : rawStatus === 'rejected'
              ? 'REJECTED'
              : 'PENDING';

      if (upperStatus === 'ACCEPTED') {
        acceptedCount += 1;
        completedCategories.add(String(doc.category));
      } else if (upperStatus === 'REVIEW') {
        reviewCount += 1;
      } else if (upperStatus === 'REJECTED') {
        rejectedCount += 1;
      }

      return {
        id: String(doc.id),
        fileName: String(doc.original_filename),
        category: String(doc.category),
        uploadedAt: String(doc.created_at),
        readinessScore: latest ? Number(latest.readiness_score) : undefined,
        status: upperStatus,
      };
    });

    const totalUploaded = rows.length;
    const verifiedCount = acceptedCount + reviewCount + rejectedCount;
    const requiredCategoriesCount = 8;
    const completedCategoriesCount = completedCategories.size;
    const onboardingProgressPercent = Math.min(
      100,
      Math.round((completedCategoriesCount / requiredCategoriesCount) * 100)
    );

    res.status(200).json({
      success: true,
      totalUploaded,
      verifiedCount,
      acceptedCount,
      reviewCount,
      rejectedCount,
      requiresAttentionCount: reviewCount + rejectedCount,
      onboardingProgressPercent,
      requiredCategoriesCount,
      completedCategoriesCount,
      recentActivity: activity.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
}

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

    const items = (data ?? []).map(row => {
      const doc = Array.isArray(row.documents) ? row.documents[0] : row.documents;
      return {
        reviewId: row.document_id, documentId: row.document_id, verificationId: row.id,
        fileName: doc?.original_filename, category: doc?.category, submittedAt: row.evaluated_at,
        readinessScore: row.readiness_score, status: 'REVIEW',
        warnings: Array.isArray(row.checks) ? row.checks.filter(check => check.status !== 'pass').map(check => check.message) : [],
      };
    });
    res.status(200).json({ success: true, items, data });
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
    const documentId = String(req.params.documentId ?? req.params.reviewId);
    const parsed = reviewDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review decision', parsed.error.flatten());
    }

    const rawDecision =
      parsed.data.decision ?? parsed.data.action?.toLowerCase();
    const reason = parsed.data.reason ?? parsed.data.notes ?? 'Reviewed by administrator';

    if (
      rawDecision !== 'approve' &&
      rawDecision !== 'reject' &&
      rawDecision !== 'request_reupload'
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', 'decision or action is required');
    }

    const supabase = getSupabaseClient();
    const newStatus = rawDecision === 'approve' ? 'accepted' : 'rejected';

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
        decision: rawDecision,
        reason,
        reviewed_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (logErr) {
      throw new AppError(500, 'REVIEW_LOG_FAILED', `Failed to log review: ${logErr.message}`);
    }

    res.status(200).json({
      success: true,
      message: `Review decision '${rawDecision}' recorded.`,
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

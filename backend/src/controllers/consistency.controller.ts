import { NextFunction, Request, Response } from 'express';
import { getSupabaseClient } from '../config/supabase';
import { checkSessionConsistency } from '../services/consistency.service';
import type { SessionConsistencyReport } from '../types/verification.types';

function forDisplay(report: SessionConsistencyReport) {
  return { ...report, documentsCompared: report.comparedDocumentCount, lastCheckedAt: report.checkedAt,
    overallStatus: report.comparedDocumentCount < 2 ? 'PENDING' : report.isConsistent ? 'CONSISTENT' : 'DISCREPANCY_FOUND',
    comparisons: report.mismatches.map(m => ({ field: m.field, status: 'MISMATCH', note: m.message,
      values: m.values.map(value => ({ ...value, documentName: value.category.replace(/_/g, ' ') })) })),
  };
}

export async function evaluateSessionConsistency(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sessionId } = req.params;
    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';

    const report = await checkSessionConsistency(
      String(sessionId),
      req.user!.userId,
      isAdmin
    );

    res.status(200).json({ success: true, data: report, report: forDisplay(report) });
  } catch (err) {
    next(err);
  }
}

export async function getLatestUserConsistency(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { data: session } = await supabase
      .from('onboarding_sessions')
      .select('id')
      .eq('user_id', req.user!.userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!session?.id) {
      const emptyReport = {
        sessionId: '',
        isConsistent: true,
        comparedDocumentCount: 0,
        mismatches: [],
        checkedAt: new Date().toISOString(),
      };
      res.status(200).json({ success: true, report: forDisplay(emptyReport), data: emptyReport });
      return;
    }

    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';
    const report = await checkSessionConsistency(
      String(session.id),
      req.user!.userId,
      isAdmin
    );

    res.status(200).json({ success: true, report: forDisplay(report), data: report });
  } catch (err) {
    next(err);
  }
}

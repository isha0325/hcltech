import { NextFunction, Request, Response } from 'express';
import { getSupabaseClient } from '../config/supabase';
import { checkSessionConsistency } from '../services/consistency.service';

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

    res.status(200).json({ success: true, data: report, report });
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
      res.status(200).json({ success: true, report: emptyReport, data: emptyReport });
      return;
    }

    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';
    const report = await checkSessionConsistency(
      String(session.id),
      req.user!.userId,
      isAdmin
    );

    res.status(200).json({ success: true, report, data: report });
  } catch (err) {
    next(err);
  }
}

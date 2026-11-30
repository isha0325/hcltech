import { NextFunction, Request, Response } from 'express';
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

    res.status(200).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

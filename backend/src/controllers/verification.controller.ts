import { NextFunction, Request, Response } from 'express';
import { getVerificationReportByDocumentId } from '../services/verification-engine.service';

export async function getVerificationReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { documentId } = req.params;
    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'reviewer';

    const report = await getVerificationReportByDocumentId(
      String(documentId),
      req.user!.userId,
      isAdmin
    );

    res.status(200).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}


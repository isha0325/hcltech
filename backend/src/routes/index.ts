import { Router, Request, Response } from 'express';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'document-quality-guardian-backend',
    timestamp: new Date().toISOString(),
  });
});

export default router;

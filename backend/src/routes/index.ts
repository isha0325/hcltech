import { Router, Request, Response } from 'express';
import documentRoutes from './document.routes';
import verificationRoutes from './verification.routes';
import consistencyRoutes from './consistency.routes';
import rulesRoutes from './rules.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'document-quality-guardian-backend',
    timestamp: new Date().toISOString(),
  });
});

router.use('/documents', documentRoutes);
router.use('/verification', verificationRoutes);
router.use('/consistency', consistencyRoutes);
router.use('/rules', rulesRoutes);
router.use('/admin', adminRoutes);

export default router;

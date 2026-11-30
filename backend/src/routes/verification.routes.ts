import { Router } from 'express';
import { getVerificationReport } from '../controllers/verification.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/:documentId', getVerificationReport);

export default router;


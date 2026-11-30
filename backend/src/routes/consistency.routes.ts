import { Router } from 'express';
import { evaluateSessionConsistency } from '../controllers/consistency.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post('/:sessionId/check', evaluateSessionConsistency);

export default router;

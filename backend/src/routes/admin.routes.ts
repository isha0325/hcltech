import { Router } from 'express';
import { getReviewQueue, submitReviewDecision } from '../controllers/admin.controller';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/review-queue', getReviewQueue);
router.post('/review-queue/:documentId/decision', submitReviewDecision);
router.post('/review-queue/:reviewId/action', submitReviewDecision);

export default router;

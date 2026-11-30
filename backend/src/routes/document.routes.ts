import { Router } from 'express';
import {
  createOnboardingSession,
  getDocumentPreviewUrl,
  listSessionDocuments,
  uploadAndVerifyDocument,
} from '../controllers/document.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { uploadDocumentMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.use(requireAuth);

router.post('/sessions', createOnboardingSession);
router.post('/upload', uploadDocumentMiddleware.single('file'), uploadAndVerifyDocument);
router.get('/session/:sessionId', listSessionDocuments);
router.get('/:id/preview', getDocumentPreviewUrl);

export default router;

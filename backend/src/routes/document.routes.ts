import { Router } from 'express';
import {
  createOnboardingSession,
  getDocumentPreviewUrl,
  getDocumentVerificationForFrontend,
  listSessionDocuments,
  listUserDocuments,
  uploadAndVerifyDocument,
} from '../controllers/document.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { uploadDocumentMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', listUserDocuments);
router.post('/sessions', createOnboardingSession);
router.post('/upload', uploadDocumentMiddleware.single('file'), uploadAndVerifyDocument);
router.post('/:documentId/verify', getDocumentVerificationForFrontend);
router.get('/:documentId/verification', getDocumentVerificationForFrontend);
router.get('/session/:sessionId', listSessionDocuments);
router.get('/:id/preview', getDocumentPreviewUrl);

export default router;

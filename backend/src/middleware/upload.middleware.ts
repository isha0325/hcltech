import multer from 'multer';
import { AppError } from './error.middleware';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const uploadDocumentMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(
        new AppError(
          400,
          'UNSUPPORTED_FILE_TYPE',
          'Only JPEG, PNG, and PDF documents are supported'
        )
      );
      return;
    }
    callback(null, true);
  },
});

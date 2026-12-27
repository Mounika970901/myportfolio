import multer from 'multer';
import { ApiError } from '../utils/apiError.js';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_PDF_MIMES,
  MAX_IMAGE_BYTES,
  MAX_PDF_BYTES,
  detectFileSignature,
} from '../utils/fileSignature.js';

const storage = multer.memoryStorage();

export const uploadMediaMulter = multer({
  storage,
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 10,
  },
  fileFilter(_req, file, cb) {
    const allowed = ALLOWED_IMAGE_MIMES.has(file.mimetype) || ALLOWED_PDF_MIMES.has(file.mimetype);
    if (!allowed) {
      return cb(new ApiError(400, 'Unsupported file type. Allowed formats: JPG, JPEG, PNG, WEBP, PDF.'));
    }
    return cb(null, true);
  },
});

/**
 * Verifies actual magic bytes and per-type file size limits after Multer parses the file.
 */
export function validateUploadedFile(file, { allowPdf = true, imagesOnly = false } = {}) {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'No file was provided.');
  }

  const detected = detectFileSignature(file.buffer);
  if (!detected) {
    throw new ApiError(
      400,
      'Invalid or corrupted file signature. Only genuine JPG, PNG, WEBP, and PDF files are accepted.'
    );
  }

  if (imagesOnly && !ALLOWED_IMAGE_MIMES.has(detected.mime)) {
    throw new ApiError(400, 'Only JPG, JPEG, PNG, and WEBP image files are allowed here.');
  }

  if (!allowPdf && ALLOWED_PDF_MIMES.has(detected.mime)) {
    throw new ApiError(400, 'PDF files are not allowed for this upload.');
  }

  if (detected.resourceType === 'image' && file.size > MAX_IMAGE_BYTES) {
    throw new ApiError(400, 'Image exceeds maximum allowed size of 5 MB.');
  }

  if (detected.resourceType === 'raw' && file.size > MAX_PDF_BYTES) {
    throw new ApiError(400, 'PDF exceeds maximum allowed size of 10 MB.');
  }

  return detected;
}


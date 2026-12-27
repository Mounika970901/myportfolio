import { Media, MEDIA_CATEGORIES } from '../models/Media.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateUploadedFile } from '../middleware/upload.js';
import { countMediaReferences, deleteMediaBinary, saveMediaBuffer } from '../services/mediaService.js';
import { getGridFSFileStream } from '../services/gridfsService.js';
import { cleanString } from '../utils/sanitize.js';
import { logActivity } from '../services/activityService.js';

export const uploadMedia = asyncHandler(async (req, res) => {
  const category = MEDIA_CATEGORIES.includes(req.body.category) ? req.body.category : 'other';
  const allowPdf = category === 'certification' || category === 'resume' || category === 'other';
  const detected = validateUploadedFile(req.file, { allowPdf, imagesOnly: !allowPdf });

  const { media, reused } = await saveMediaBuffer({
    buffer: req.file.buffer,
    originalName: req.file.originalname,
    detected,
    category,
    altText: cleanString(req.body.altText || '', 300),
  });

  if (!reused) {
    await logActivity({
      action: 'upload',
      entityType: 'media',
      entityId: media._id,
      summary: `Uploaded ${media.originalName} (${media.category}) to MongoDB`,
      adminEmail: req.admin.email,
    });
  }

  res.status(reused ? 200 : 201).json({
    success: true,
    item: media,
    reused,
    message: reused
      ? 'This exact file already exists in MongoDB; reused existing asset.'
      : 'Saved directly to MongoDB.',
  });
});

/**
 * Public streaming route for files stored in MongoDB GridFS (GET /api/media/:id).
 */
export const serveMedia = asyncHandler(async (req, res) => {
  const result = await getGridFSFileStream(req.params.id);
  if (!result) {
    throw new ApiError(404, 'Media file not found.');
  }

  const { file, stream } = result;
  const contentType = file.contentType || file.metadata?.mimeType || 'application/octet-stream';
  const etag = `"${file._id.toString()}-${file.length}"`;

  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(file.length));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('ETag', etag);
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Content-Disposition', 'inline');

  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(404).json({ success: false, message: 'Media stream unavailable.' });
    } else {
      res.end();
    }
  });

  return stream.pipe(res);
});

export const getMedia = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.category && MEDIA_CATEGORIES.includes(req.query.category)) {
    filter.category = req.query.category;
  }
  if (req.query.resourceType === 'image' || req.query.resourceType === 'raw') {
    filter.resourceType = req.query.resourceType;
  }

  const [items, total] = await Promise.all([
    Media.find(filter).sort({ uploadedAt: -1 }).skip(skip).limit(limit),
    Media.countDocuments(filter),
  ]);

  const enriched = await Promise.all(
    items.map(async (item) => {
      const refCount = await countMediaReferences(item.publicId);
      return { ...item.toJSON(), refCount };
    })
  );

  res.status(200).json({
    success: true,
    items: enriched,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw new ApiError(404, 'Media item not found.');

  const refCount = await countMediaReferences(media.publicId);
  if (refCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete this asset because it is currently referenced by ${refCount} content item${refCount > 1 ? 's' : ''}. Remove or replace it there first.`,
      { refCount },
      'MEDIA_IN_USE'
    );
  }

  await deleteMediaBinary(media);
  await Media.deleteOne({ _id: media._id });

  await logActivity({
    action: 'delete',
    entityType: 'media',
    entityId: media._id,
    summary: `Deleted media "${media.originalName}" from MongoDB`,
    adminEmail: req.admin.email,
  });

  res.status(200).json({ success: true, message: 'Media deleted from MongoDB.' });
});

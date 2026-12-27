import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import { ApiError } from '../utils/apiError.js';

const BUCKET_NAME = 'media_files';

function getBucket() {
  const db = mongoose.connection.db;
  if (!db) {
    throw new ApiError(503, 'MongoDB is not connected. Cannot store or serve media.');
  }
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
}

/**
 * Streams a validated file buffer directly into MongoDB GridFS.
 */
export function uploadBufferToGridFS(buffer, { originalName = 'asset', mimeType = 'application/octet-stream', category = 'other', resourceType = 'image' } = {}) {
  const bucket = getBucket();
  const safeName = String(originalName || 'asset').replace(/[^\w.\- ]/g, '_').slice(0, 180);

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(safeName, {
      contentType: mimeType,
      metadata: {
        originalName: safeName,
        mimeType,
        category,
        resourceType,
        uploadedAt: new Date(),
      },
    });

    uploadStream.on('error', (err) => {
      reject(new ApiError(500, `MongoDB GridFS upload failed: ${err.message}`));
    });

    uploadStream.on('finish', () => {
      const id = uploadStream.id.toString();
      resolve({
        gridFsId: uploadStream.id,
        url: `/api/media/${id}`,
        publicId: `gridfs:${id}`,
        bytes: buffer.length,
        resourceType,
      });
    });

    Readable.from(buffer).pipe(uploadStream);
  });
}

/**
 * Returns GridFS file metadata + open download stream, or null if not found.
 */
export async function getGridFSFileStream(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const bucket = getBucket();
  const objectId = new mongoose.Types.ObjectId(id);
  const files = await bucket.find({ _id: objectId }).limit(1).toArray();
  if (!files || files.length === 0) return null;

  return {
    file: files[0],
    stream: bucket.openDownloadStream(objectId),
  };
}

/**
 * Deletes a file from MongoDB GridFS by ObjectId.
 */
export async function deleteFromGridFS(gridFsId) {
  if (!gridFsId) return false;
  try {
    const bucket = getBucket();
    const objectId = typeof gridFsId === 'string' ? new mongoose.Types.ObjectId(gridFsId) : gridFsId;
    await bucket.delete(objectId);
    return true;
  } catch (err) {
    console.warn(`[gridfs] Failed to delete ${gridFsId}:`, err.message);
    return false;
  }
}


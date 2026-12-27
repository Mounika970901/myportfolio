import { getCloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

export function uploadBufferToCloudinary(buffer, { folderSuffix = 'media', resourceType = 'image', originalName = 'asset' } = {}) {
  const cloudinary = getCloudinary();
  if (!cloudinary) {
    throw new ApiError(
      503,
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.',
      null,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  const safeBaseName = String(originalName || 'asset')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 48) || 'asset';

  const folder = `${env.cloudinaryFolder}/${folderSuffix}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        public_id: `${safeBaseName}_${Date.now()}`,
        overwrite: false,
        unique_filename: true,
        ...(resourceType === 'image' ? { quality: 'auto', fetch_format: 'auto' } : {}),
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(502, `Cloudinary upload failed: ${error.message}`));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type === 'raw' ? 'raw' : 'image',
          format: result.format || '',
          bytes: result.bytes || buffer.length,
          width: result.width || null,
          height: result.height || null,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (!publicId) return false;
  const cloudinary = getCloudinary();
  if (!cloudinary) return false;
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType === 'raw' ? 'raw' : 'image',
      invalidate: true,
    });
    return true;
  } catch (err) {
    console.warn(`[cloudinary] Failed to delete ${publicId}:`, err.message);
    return false;
  }
}


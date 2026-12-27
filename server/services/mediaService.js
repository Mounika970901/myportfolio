import crypto from 'node:crypto';
import { Media, MEDIA_CATEGORIES } from '../models/Media.js';
import { Project } from '../models/Project.js';
import { Education } from '../models/Education.js';
import { Certification } from '../models/Certification.js';
import { Settings } from '../models/Settings.js';
import { deleteFromGridFS, uploadBufferToGridFS } from './gridfsService.js';
import { deleteFromCloudinary } from './cloudinaryService.js';

export function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function normalizeCategory(category) {
  return MEDIA_CATEGORIES.includes(category) ? category : 'other';
}

/**
 * Checks if a buffer with the same SHA-256 already exists in MongoDB; if so, reuses it
 * instead of storing duplicate binaries. New files are saved directly in MongoDB GridFS.
 */
export async function saveMediaBuffer({
  buffer,
  originalName,
  detected,
  category = 'other',
  altText = '',
  sourceUrl = '',
}) {
  const sha256 = computeSha256(buffer);
  const existing = await Media.findOne({ sha256 });
  if (existing) {
    return { media: existing, reused: true };
  }

  const safeCategory = normalizeCategory(category);
  const uploadResult = await uploadBufferToGridFS(buffer, {
    originalName,
    mimeType: detected.mime,
    category: safeCategory,
    resourceType: detected.resourceType,
  });

  const media = await Media.create({
    originalName: String(originalName || 'asset').slice(0, 255),
    imageUrl: uploadResult.url,
    publicId: uploadResult.publicId,
    storage: 'mongodb',
    gridFsId: uploadResult.gridFsId,
    resourceType: uploadResult.resourceType,
    format: detected.ext,
    mimeType: detected.mime,
    bytes: uploadResult.bytes,
    width: null,
    height: null,
    sha256,
    category: safeCategory,
    altText: String(altText || '').slice(0, 300),
    sourceUrl: String(sourceUrl || '').slice(0, 600),
  });

  return { media, reused: false };
}

/**
 * Deletes the underlying binary from MongoDB GridFS (or legacy Cloudinary if applicable).
 */
export async function deleteMediaBinary(mediaDoc) {
  if (!mediaDoc) return false;
  if (mediaDoc.storage === 'cloudinary' && mediaDoc.publicId && !mediaDoc.publicId.startsWith('gridfs:')) {
    return deleteFromCloudinary(mediaDoc.publicId, mediaDoc.resourceType || 'image');
  }
  const gridId = mediaDoc.gridFsId || (mediaDoc.publicId?.startsWith('gridfs:') ? mediaDoc.publicId.slice(7) : null);
  return deleteFromGridFS(gridId);
}

/**
 * Counts live references to a Media publicId across all content collections.
 */
export async function countMediaReferences(publicId, { excludeModel = null, excludeId = null } = {}) {
  if (!publicId) return 0;

  const projectQuery = {
    $or: [{ 'thumbnail.publicId': publicId }, { 'images.publicId': publicId }],
  };
  if (excludeModel === 'Project' && excludeId) {
    projectQuery._id = { $ne: excludeId };
  }

  const eduQuery = {
    $or: [{ 'image.publicId': publicId }, { 'logo.publicId': publicId }],
  };
  if (excludeModel === 'Education' && excludeId) {
    eduQuery._id = { $ne: excludeId };
  }

  const certQuery = { 'certificateFile.publicId': publicId };
  if (excludeModel === 'Certification' && excludeId) {
    certQuery._id = { $ne: excludeId };
  }

  const settingsQuery = {
    $or: [{ 'resumeFile.publicId': publicId }, { 'profileImage.publicId': publicId }],
  };
  if (excludeModel === 'Settings' && excludeId) {
    settingsQuery._id = { $ne: excludeId };
  }

  const [projects, education, certifications, settings] = await Promise.all([
    Project.countDocuments(projectQuery),
    Education.countDocuments(eduQuery),
    Certification.countDocuments(certQuery),
    Settings.countDocuments(settingsQuery),
  ]);

  return projects + education + certifications + settings;
}

/**
 * Removes a previous asset ONLY when no MongoDB document references it anymore.
 */
export async function cleanupUnreferencedAsset(publicId, resourceType = 'image') {
  if (!publicId) return { deleted: false, reason: 'no_public_id' };
  const refCount = await countMediaReferences(publicId);
  if (refCount > 0) {
    return { deleted: false, reason: 'still_referenced', refCount };
  }
  const mediaDoc = await Media.findOne({ publicId });
  let deleted = false;
  if (mediaDoc) {
    deleted = await deleteMediaBinary(mediaDoc);
    await Media.deleteOne({ _id: mediaDoc._id });
  } else if (publicId.startsWith('gridfs:')) {
    deleted = await deleteFromGridFS(publicId.slice(7));
  } else {
    deleted = await deleteFromCloudinary(publicId, resourceType);
  }
  return { deleted, reason: 'cleaned_up' };
}

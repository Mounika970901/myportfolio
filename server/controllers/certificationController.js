import { Certification } from '../models/Certification.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanString, sanitizeUrl } from '../utils/sanitize.js';
import { cleanupUnreferencedAsset } from '../services/mediaService.js';
import { emitPortfolioUpdate } from '../sockets/socket.js';
import { logActivity } from '../services/activityService.js';

function normalizeFile(file) {
  if (!file || typeof file !== 'object' || !file.url) {
    return { mediaId: null, url: '', publicId: '', resourceType: '', originalName: '', alt: '' };
  }
  return {
    mediaId: file.mediaId || null,
    url: sanitizeUrl(file.url),
    publicId: cleanString(file.publicId || '', 255),
    resourceType: file.resourceType === 'raw' ? 'raw' : 'image',
    originalName: cleanString(file.originalName || '', 255),
    alt: cleanString(file.alt || '', 255),
  };
}

export const getPublicCertifications = asyncHandler(async (_req, res) => {
  const items = await Certification.find({ isPublished: true }).sort({ displayOrder: 1, createdAt: -1 });
  res.status(200).json({ success: true, items });
});

export const getAdminCertifications = asyncHandler(async (_req, res) => {
  const items = await Certification.find().sort({ displayOrder: 1, createdAt: -1 });
  res.status(200).json({ success: true, items });
});

export const createCertification = asyncHandler(async (req, res) => {
  const data = req.body;
  const count = await Certification.countDocuments();
  const item = await Certification.create({
    title: cleanString(data.title, 200),
    issuingOrganization: cleanString(data.issuingOrganization, 200),
    issueDate: cleanString(data.issueDate || '', 60),
    credentialId: cleanString(data.credentialId || '', 140),
    credentialUrl: sanitizeUrl(data.credentialUrl),
    description: cleanString(data.description || '', 2000),
    certificateFile: normalizeFile(data.certificateFile),
    displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : count,
    isPublished: Boolean(data.isPublished),
  });

  await logActivity({
    action: 'create',
    entityType: 'certification',
    entityId: item._id,
    summary: `Added certification "${item.title}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('certifications', 'created', { id: item._id });
  res.status(201).json({ success: true, item });
});

export const updateCertification = asyncHandler(async (req, res) => {
  const item = await Certification.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Certification not found.');

  const prevPublicId = item.certificateFile?.publicId;
  const prevType = item.certificateFile?.resourceType || 'image';
  const data = req.body;

  if (data.title !== undefined) item.title = cleanString(data.title, 200);
  if (data.issuingOrganization !== undefined) item.issuingOrganization = cleanString(data.issuingOrganization, 200);
  if (data.issueDate !== undefined) item.issueDate = cleanString(data.issueDate, 60);
  if (data.credentialId !== undefined) item.credentialId = cleanString(data.credentialId, 140);
  if (data.credentialUrl !== undefined) item.credentialUrl = sanitizeUrl(data.credentialUrl);
  if (data.description !== undefined) item.description = cleanString(data.description, 2000);
  if (data.certificateFile !== undefined) item.certificateFile = normalizeFile(data.certificateFile);
  if (typeof data.displayOrder === 'number') item.displayOrder = data.displayOrder;
  if (typeof data.isPublished === 'boolean') item.isPublished = data.isPublished;

  await item.save();

  if (prevPublicId && prevPublicId !== item.certificateFile?.publicId) {
    cleanupUnreferencedAsset(prevPublicId, prevType).catch(() => {});
  }

  await logActivity({
    action: 'update',
    entityType: 'certification',
    entityId: item._id,
    summary: `Updated certification "${item.title}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('certifications', 'updated', { id: item._id });
  res.status(200).json({ success: true, item });
});

export const deleteCertification = asyncHandler(async (req, res) => {
  const item = await Certification.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Certification not found.');

  const prevId = item.certificateFile?.publicId;
  const prevType = item.certificateFile?.resourceType || 'image';
  await Certification.deleteOne({ _id: item._id });
  if (prevId) cleanupUnreferencedAsset(prevId, prevType).catch(() => {});

  await logActivity({
    action: 'delete',
    entityType: 'certification',
    entityId: item._id,
    summary: `Deleted certification "${item.title}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('certifications', 'deleted', { id: item._id });
  res.status(200).json({ success: true, message: 'Certification deleted.' });
});

export const reorderCertifications = asyncHandler(async (req, res) => {
  const ops = req.body.items.map(({ id, displayOrder }) => ({
    updateOne: { filter: { _id: id }, update: { $set: { displayOrder } } },
  }));
  await Certification.bulkWrite(ops);
  emitPortfolioUpdate('certifications', 'reordered');
  res.status(200).json({ success: true, message: 'Certification order updated.' });
});


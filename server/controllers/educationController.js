import { Education } from '../models/Education.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanString, sanitizeUrl } from '../utils/sanitize.js';
import { cleanupUnreferencedAsset } from '../services/mediaService.js';
import { emitPortfolioUpdate } from '../sockets/socket.js';
import { logActivity } from '../services/activityService.js';

function normalizeMediaRef(ref) {
  if (!ref || typeof ref !== 'object' || !ref.url) {
    return { mediaId: null, url: '', publicId: '', alt: '' };
  }
  return {
    mediaId: ref.mediaId || null,
    url: sanitizeUrl(ref.url),
    publicId: cleanString(ref.publicId || '', 255),
    alt: cleanString(ref.alt || '', 255),
  };
}

export const getPublicEducation = asyncHandler(async (_req, res) => {
  const items = await Education.find({ isPublished: true }).sort({ displayOrder: 1, createdAt: 1 });
  res.status(200).json({ success: true, items });
});

export const getAdminEducation = asyncHandler(async (_req, res) => {
  const items = await Education.find().sort({ displayOrder: 1, createdAt: 1 });
  res.status(200).json({ success: true, items });
});

export const createEducation = asyncHandler(async (req, res) => {
  const data = req.body;
  const count = await Education.countDocuments();
  const item = await Education.create({
    qualification: cleanString(data.qualification, 200),
    institution: cleanString(data.institution, 240),
    affiliation: cleanString(data.affiliation || '', 200),
    location: cleanString(data.location || '', 160),
    year: cleanString(data.year || '', 60),
    grade: cleanString(data.grade || '', 80),
    description: cleanString(data.description || '', 2000),
    image: normalizeMediaRef(data.image),
    logo: normalizeMediaRef(data.logo),
    displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : count,
    isPublished: data.isPublished !== false,
  });

  await logActivity({
    action: 'create',
    entityType: 'education',
    entityId: item._id,
    summary: `Added education "${item.qualification}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('education', 'created', { id: item._id });
  res.status(201).json({ success: true, item });
});

export const updateEducation = asyncHandler(async (req, res) => {
  const item = await Education.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Education record not found.');

  const prevIds = [item.image?.publicId, item.logo?.publicId].filter(Boolean);
  const data = req.body;

  if (data.qualification !== undefined) item.qualification = cleanString(data.qualification, 200);
  if (data.institution !== undefined) item.institution = cleanString(data.institution, 240);
  if (data.affiliation !== undefined) item.affiliation = cleanString(data.affiliation, 200);
  if (data.location !== undefined) item.location = cleanString(data.location, 160);
  if (data.year !== undefined) item.year = cleanString(data.year, 60);
  if (data.grade !== undefined) item.grade = cleanString(data.grade, 80);
  if (data.description !== undefined) item.description = cleanString(data.description, 2000);
  if (data.image !== undefined) item.image = normalizeMediaRef(data.image);
  if (data.logo !== undefined) item.logo = normalizeMediaRef(data.logo);
  if (typeof data.displayOrder === 'number') item.displayOrder = data.displayOrder;
  if (typeof data.isPublished === 'boolean') item.isPublished = data.isPublished;

  await item.save();

  const currIds = new Set([item.image?.publicId, item.logo?.publicId].filter(Boolean));
  for (const oldId of prevIds) {
    if (!currIds.has(oldId)) cleanupUnreferencedAsset(oldId).catch(() => {});
  }

  await logActivity({
    action: 'update',
    entityType: 'education',
    entityId: item._id,
    summary: `Updated education "${item.qualification}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('education', 'updated', { id: item._id });
  res.status(200).json({ success: true, item });
});

export const deleteEducation = asyncHandler(async (req, res) => {
  const item = await Education.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Education record not found.');

  const assetIds = [item.image?.publicId, item.logo?.publicId].filter(Boolean);
  await Education.deleteOne({ _id: item._id });
  for (const id of assetIds) cleanupUnreferencedAsset(id).catch(() => {});

  await logActivity({
    action: 'delete',
    entityType: 'education',
    entityId: item._id,
    summary: `Deleted education "${item.qualification}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('education', 'deleted', { id: item._id });
  res.status(200).json({ success: true, message: 'Education record deleted.' });
});

export const reorderEducation = asyncHandler(async (req, res) => {
  const ops = req.body.items.map(({ id, displayOrder }) => ({
    updateOne: { filter: { _id: id }, update: { $set: { displayOrder } } },
  }));
  await Education.bulkWrite(ops);
  emitPortfolioUpdate('education', 'reordered');
  res.status(200).json({ success: true, message: 'Education order updated.' });
});


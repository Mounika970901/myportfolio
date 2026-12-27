import { Experience } from '../models/Experience.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanString } from '../utils/sanitize.js';
import { emitPortfolioUpdate } from '../sockets/socket.js';
import { logActivity } from '../services/activityService.js';

export const getPublicExperience = asyncHandler(async (_req, res) => {
  const items = await Experience.find({ isPublished: true }).sort({ displayOrder: 1, createdAt: 1 });
  res.status(200).json({ success: true, items });
});

export const getAdminExperience = asyncHandler(async (_req, res) => {
  const items = await Experience.find().sort({ displayOrder: 1, createdAt: 1 });
  res.status(200).json({ success: true, items });
});

export const createExperience = asyncHandler(async (req, res) => {
  const data = req.body;
  const count = await Experience.countDocuments();
  const item = await Experience.create({
    title: cleanString(data.title, 200),
    organization: cleanString(data.organization, 240),
    period: cleanString(data.period || '', 80),
    type: ['leadership', 'volunteer', 'experience'].includes(data.type) ? data.type : 'leadership',
    description: cleanString(data.description || '', 2000),
    responsibilities: Array.isArray(data.responsibilities)
      ? data.responsibilities.map((r) => cleanString(r, 300)).filter(Boolean)
      : [],
    relatedItems: Array.isArray(data.relatedItems)
      ? data.relatedItems.map((r) => cleanString(r, 160)).filter(Boolean)
      : [],
    displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : count,
    isPublished: data.isPublished !== false,
  });

  await logActivity({
    action: 'create',
    entityType: 'experience',
    entityId: item._id,
    summary: `Added experience "${item.title}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('experience', 'created', { id: item._id });
  res.status(201).json({ success: true, item });
});

export const updateExperience = asyncHandler(async (req, res) => {
  const item = await Experience.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Experience record not found.');

  const data = req.body;
  if (data.title !== undefined) item.title = cleanString(data.title, 200);
  if (data.organization !== undefined) item.organization = cleanString(data.organization, 240);
  if (data.period !== undefined) item.period = cleanString(data.period, 80);
  if (['leadership', 'volunteer', 'experience'].includes(data.type)) item.type = data.type;
  if (data.description !== undefined) item.description = cleanString(data.description, 2000);
  if (Array.isArray(data.responsibilities)) {
    item.responsibilities = data.responsibilities.map((r) => cleanString(r, 300)).filter(Boolean);
  }
  if (Array.isArray(data.relatedItems)) {
    item.relatedItems = data.relatedItems.map((r) => cleanString(r, 160)).filter(Boolean);
  }
  if (typeof data.displayOrder === 'number') item.displayOrder = data.displayOrder;
  if (typeof data.isPublished === 'boolean') item.isPublished = data.isPublished;

  await item.save();

  await logActivity({
    action: 'update',
    entityType: 'experience',
    entityId: item._id,
    summary: `Updated experience "${item.title}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('experience', 'updated', { id: item._id });
  res.status(200).json({ success: true, item });
});

export const deleteExperience = asyncHandler(async (req, res) => {
  const item = await Experience.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Experience record not found.');
  await Experience.deleteOne({ _id: item._id });

  await logActivity({
    action: 'delete',
    entityType: 'experience',
    entityId: item._id,
    summary: `Deleted experience "${item.title}"`,
    adminEmail: req.admin.email,
  });
  emitPortfolioUpdate('experience', 'deleted', { id: item._id });
  res.status(200).json({ success: true, message: 'Experience record deleted.' });
});

export const reorderExperience = asyncHandler(async (req, res) => {
  const ops = req.body.items.map(({ id, displayOrder }) => ({
    updateOne: { filter: { _id: id }, update: { $set: { displayOrder } } },
  }));
  await Experience.bulkWrite(ops);
  emitPortfolioUpdate('experience', 'reordered');
  res.status(200).json({ success: true, message: 'Experience order updated.' });
});


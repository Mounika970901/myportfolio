import { Project } from '../models/Project.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { cleanString, sanitizeUrl } from '../utils/sanitize.js';
import { cleanupUnreferencedAsset } from '../services/mediaService.js';
import { emitPortfolioUpdate } from '../sockets/socket.js';
import { logActivity } from '../services/activityService.js';

function normalizeMediaRef(ref) {
  if (!ref || typeof ref !== 'object' || !ref.url) {
    return { mediaId: null, url: '', publicId: '', alt: '', originalName: '' };
  }
  return {
    mediaId: ref.mediaId || null,
    url: sanitizeUrl(ref.url),
    publicId: cleanString(ref.publicId || '', 255),
    alt: cleanString(ref.alt || '', 255),
    originalName: cleanString(ref.originalName || '', 255),
  };
}

function buildPublicProjectFilter(extra = {}) {
  return {
    isPublished: true,
    githubIsPrivate: { $ne: true },
    ...extra,
  };
}

async function generateUniqueSlug(title, excludeId = null) {
  const base = slugify(title) || `project-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Project.exists(query);
    if (!exists) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

export const getPublicProjects = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = buildPublicProjectFilter();
  const [items, total] = await Promise.all([
    Project.find(filter)
      .select('-manuallyEditedFields')
      .sort({ displayOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getPublicProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
  const query = isObjectId
    ? buildPublicProjectFilter({ _id: id })
    : buildPublicProjectFilter({ slug: String(id).toLowerCase() });

  const project = await Project.findOne(query).select('-manuallyEditedFields');
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }
  res.status(200).json({ success: true, item: project });
});

export const getAdminProjects = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Project.find().sort({ displayOrder: 1, createdAt: -1 }).skip(skip).limit(limit),
    Project.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const data = req.body;
  const slug = await generateUniqueSlug(data.slug || data.title);

  // Never allow publishing a private repository publicly without explicit unmarking
  const isPrivate = Boolean(data.githubIsPrivate);
  const isPublished = isPrivate ? false : Boolean(data.isPublished);

  const count = await Project.countDocuments();
  const project = await Project.create({
    title: cleanString(data.title, 160),
    slug,
    summary: cleanString(data.summary || '', 400),
    description: cleanString(data.description, 10000),
    technologies: Array.isArray(data.technologies)
      ? [...new Set(data.technologies.map((t) => cleanString(t, 60)).filter(Boolean))]
      : [],
    features: Array.isArray(data.features)
      ? data.features.map((f) => cleanString(f, 300)).filter(Boolean)
      : [],
    role: cleanString(data.role || '', 120),
    contribution: cleanString(data.contribution || '', 3000),
    year: cleanString(data.year || '', 20),
    category: cleanString(data.category || '', 80),
    thumbnail: normalizeMediaRef(data.thumbnail),
    images: Array.isArray(data.images) ? data.images.map(normalizeMediaRef).filter((i) => i.url) : [],
    githubLink: sanitizeUrl(data.githubLink),
    githubRepositoryId: typeof data.githubRepositoryId === 'number' ? data.githubRepositoryId : null,
    githubOwner: cleanString(data.githubOwner || '', 100),
    githubRepositoryName: cleanString(data.githubRepositoryName || '', 120),
    githubTopics: Array.isArray(data.githubTopics)
      ? data.githubTopics.map((t) => cleanString(t, 60)).filter(Boolean)
      : [],
    githubPrimaryLanguage: cleanString(data.githubPrimaryLanguage || '', 60),
    githubStars: Number(data.githubStars) || 0,
    githubForks: Number(data.githubForks) || 0,
    githubLicense: cleanString(data.githubLicense || '', 60),
    githubDefaultBranch: cleanString(data.githubDefaultBranch || 'main', 80),
    githubIsPrivate: isPrivate,
    githubCreatedAt: data.githubCreatedAt || null,
    githubUpdatedAt: data.githubUpdatedAt || null,
    githubSyncedAt: data.githubRepositoryId ? new Date() : null,
    readmeContent: typeof data.readmeContent === 'string' ? data.readmeContent.slice(0, 60000) : '',
    readmeSections: data.readmeSections || {},
    liveDemoLink: sanitizeUrl(data.liveDemoLink),
    displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : count,
    isFeatured: Boolean(data.isFeatured),
    isPublished,
  });

  await logActivity({
    action: 'create',
    entityType: 'project',
    entityId: project._id,
    summary: `Created project "${project.title}"${project.isPublished ? ' (published)' : ' (draft)'}`,
    adminEmail: req.admin.email,
  });

  if (project.isPublished) {
    emitPortfolioUpdate('projects', 'created', { id: project._id });
  }

  res.status(201).json({ success: true, item: project });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const data = req.body;
  const previousPublicIds = new Set();
  if (project.thumbnail?.publicId) previousPublicIds.add(project.thumbnail.publicId);
  for (const img of project.images || []) {
    if (img.publicId) previousPublicIds.add(img.publicId);
  }

  const trackedFields = ['title', 'summary', 'description', 'technologies', 'features', 'liveDemoLink'];
  const manualSet = new Set(project.manuallyEditedFields || []);
  for (const field of trackedFields) {
    if (data[field] !== undefined && project.githubRepositoryId) {
      manualSet.add(field);
    }
  }

  if (data.title && data.title !== project.title) {
    project.title = cleanString(data.title, 160);
    project.slug = await generateUniqueSlug(data.slug || data.title, project._id);
  }
  if (data.summary !== undefined) project.summary = cleanString(data.summary, 400);
  if (data.description !== undefined) project.description = cleanString(data.description, 10000);
  if (Array.isArray(data.technologies)) {
    project.technologies = [...new Set(data.technologies.map((t) => cleanString(t, 60)).filter(Boolean))];
  }
  if (Array.isArray(data.features)) {
    project.features = data.features.map((f) => cleanString(f, 300)).filter(Boolean);
  }
  if (data.role !== undefined) project.role = cleanString(data.role, 120);
  if (data.contribution !== undefined) project.contribution = cleanString(data.contribution, 3000);
  if (data.year !== undefined) project.year = cleanString(data.year, 20);
  if (data.category !== undefined) project.category = cleanString(data.category, 80);
  if (data.thumbnail !== undefined) project.thumbnail = normalizeMediaRef(data.thumbnail);
  if (Array.isArray(data.images)) {
    project.images = data.images.map(normalizeMediaRef).filter((i) => i.url);
  }
  if (data.githubLink !== undefined) project.githubLink = sanitizeUrl(data.githubLink);
  if (data.liveDemoLink !== undefined) project.liveDemoLink = sanitizeUrl(data.liveDemoLink);
  if (typeof data.displayOrder === 'number') project.displayOrder = data.displayOrder;
  if (typeof data.isFeatured === 'boolean') project.isFeatured = data.isFeatured;
  if (typeof data.isPublished === 'boolean') {
    if (project.githubIsPrivate && data.isPublished) {
      throw new ApiError(400, 'Private GitHub repositories cannot be published publicly.');
    }
    project.isPublished = data.isPublished;
  }

  project.manuallyEditedFields = [...manualSet];
  await project.save();

  // Clean up removed Cloudinary assets only if unreferenced elsewhere
  const currentPublicIds = new Set();
  if (project.thumbnail?.publicId) currentPublicIds.add(project.thumbnail.publicId);
  for (const img of project.images || []) {
    if (img.publicId) currentPublicIds.add(img.publicId);
  }
  for (const oldId of previousPublicIds) {
    if (!currentPublicIds.has(oldId)) {
      cleanupUnreferencedAsset(oldId).catch(() => {});
    }
  }

  await logActivity({
    action: 'update',
    entityType: 'project',
    entityId: project._id,
    summary: `Updated project "${project.title}"`,
    adminEmail: req.admin.email,
  });

  emitPortfolioUpdate('projects', 'updated', { id: project._id });

  res.status(200).json({ success: true, item: project });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const assetIds = [
    project.thumbnail?.publicId,
    ...(project.images || []).map((i) => i.publicId),
  ].filter(Boolean);

  await Project.deleteOne({ _id: project._id });

  for (const publicId of [...new Set(assetIds)]) {
    cleanupUnreferencedAsset(publicId).catch(() => {});
  }

  await logActivity({
    action: 'delete',
    entityType: 'project',
    entityId: project._id,
    summary: `Deleted project "${project.title}"`,
    adminEmail: req.admin.email,
  });

  emitPortfolioUpdate('projects', 'deleted', { id: project._id });

  res.status(200).json({ success: true, message: 'Project deleted.' });
});

export const reorderProjects = asyncHandler(async (req, res) => {
  const ops = req.body.items.map(({ id, displayOrder }) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { displayOrder } },
    },
  }));
  await Project.bulkWrite(ops);
  emitPortfolioUpdate('projects', 'reordered');
  res.status(200).json({ success: true, message: 'Project order updated.' });
});


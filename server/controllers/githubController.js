import { Project } from '../models/Project.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseGitHubRepoUrl } from '../services/ssrfGuard.js';
import { downloadTrustedGitHubImage, fetchGitHubRepositoryData } from '../services/githubService.js';
import { saveMediaBuffer } from '../services/mediaService.js';
import { slugify } from '../utils/slugify.js';
import { cleanString, sanitizeUrl } from '../utils/sanitize.js';
import { emitPortfolioUpdate } from '../sockets/socket.js';
import { logActivity } from '../services/activityService.js';

async function findExistingProject({ githubRepositoryId, owner, repo }) {
  const orConditions = [];
  if (typeof githubRepositoryId === 'number') {
    orConditions.push({ githubRepositoryId });
  }
  if (owner && repo) {
    orConditions.push({
      githubOwner: new RegExp(`^${owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      githubRepositoryName: new RegExp(`^${repo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
  }
  if (orConditions.length === 0) return null;
  return Project.findOne({ $or: orConditions });
}

async function importSelectedImages(urls = [], category = 'project_screenshot') {
  if (!Array.isArray(urls) || urls.length === 0) return { results: [], errors: [] };

  const results = [];
  const errors = [];
  for (const rawUrl of urls.slice(0, 8)) {
    try {
      const downloaded = await downloadTrustedGitHubImage(rawUrl);
      const { media } = await saveMediaBuffer({
        buffer: downloaded.buffer,
        originalName: downloaded.originalName,
        detected: downloaded.detected,
        category,
        altText: downloaded.originalName.replace(/\.[^.]+$/, ''),
        sourceUrl: downloaded.sourceUrl,
      });
      results.push({
        mediaId: media._id,
        url: media.imageUrl,
        publicId: media.publicId,
        alt: media.altText,
        originalName: media.originalName,
        sourceUrl: rawUrl,
      });
    } catch (err) {
      errors.push({ url: rawUrl, message: err.message });
    }
  }
  return { results, errors };
}

/**
 * GET /api/admin/github/preview/:owner/:repo
 * Fetches live repository metadata + README + candidate images without creating anything in MongoDB.
 */
export const previewGitHubRepo = asyncHandler(async (req, res) => {
  const { owner, repo } = req.params;
  parseGitHubRepoUrl(`https://github.com/${owner}/${repo}`);

  const repoData = await fetchGitHubRepositoryData(owner, repo);
  const existing = await findExistingProject({
    githubRepositoryId: repoData.githubRepositoryId,
    owner: repoData.githubOwner,
    repo: repoData.githubRepositoryName,
  });

  res.status(200).json({
    success: true,
    preview: repoData,
    duplicate: existing
      ? {
          exists: true,
          projectId: existing._id,
          title: existing.title,
          slug: existing.slug,
          isPublished: existing.isPublished,
          manuallyEditedFields: existing.manuallyEditedFields || [],
        }
      : { exists: false },
  });
});

/**
 * POST /api/admin/github/import
 * Step 1 (action: 'preview' or omitted without confirmSave): fetches metadata & detects duplicates.
 * Step 2 (confirmSave: true): downloads selected images to Cloudinary & saves as draft (or published if explicitly approved).
 */
export const importGitHubProject = asyncHandler(async (req, res) => {
  const { owner, repo } = parseGitHubRepoUrl(req.body.url);
  const confirmSave = Boolean(req.body.confirmSave);

  const repoData = await fetchGitHubRepositoryData(owner, repo);
  const existing = await findExistingProject({
    githubRepositoryId: repoData.githubRepositoryId,
    owner: repoData.githubOwner,
    repo: repoData.githubRepositoryName,
  });

  if (!confirmSave) {
    return res.status(200).json({
      success: true,
      preview: repoData,
      duplicate: existing
        ? {
            exists: true,
            projectId: existing._id,
            title: existing.title,
            slug: existing.slug,
            isPublished: existing.isPublished,
            manuallyEditedFields: existing.manuallyEditedFields || [],
          }
        : { exists: false },
    });
  }

  // Prevent duplicates unless caller uses /sync/:projectId
  if (existing) {
    throw new ApiError(
      409,
      `This repository is already imported as "${existing.title}". Use "Update Existing Project" to sync changes instead.`,
      { projectId: existing._id, title: existing.title },
      'DUPLICATE_GITHUB_REPO'
    );
  }

  // Private repo safety: never allow auto-publishing private repository data
  const explicitPublish = Boolean(req.body.isPublished) && !repoData.githubIsPrivate;

  // Download selected GitHub images safely to Cloudinary
  const selectedThumbnailUrl = req.body.selectedThumbnailUrl || '';
  const selectedGalleryUrls = Array.isArray(req.body.selectedImageUrls) ? req.body.selectedImageUrls : [];

  let thumbnail = { mediaId: null, url: '', publicId: '', alt: '', originalName: '' };
  let images = [];
  let imageErrors = [];

  if (selectedThumbnailUrl) {
    const thumbOut = await importSelectedImages([selectedThumbnailUrl], 'project_thumbnail');
    if (thumbOut.results.length > 0) {
      const { sourceUrl: _s, ...ref } = thumbOut.results[0];
      thumbnail = ref;
    }
    imageErrors = imageErrors.concat(thumbOut.errors);
  }

  if (selectedGalleryUrls.length > 0) {
    const uniqueGallery = selectedGalleryUrls.filter((u) => u !== selectedThumbnailUrl);
    if (uniqueGallery.length > 0) {
      const galOut = await importSelectedImages(uniqueGallery, 'project_screenshot');
      images = galOut.results.map(({ sourceUrl: _s, ...ref }) => ref);
      imageErrors = imageErrors.concat(galOut.errors);
    }
  }

  const finalTitle = cleanString(req.body.title || repoData.title, 160);
  const baseSlug = slugify(finalTitle) || slugify(repoData.rawName) || `project-${Date.now()}`;
  let slug = baseSlug;
  let counter = 1;
  while (await Project.exists({ slug })) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  const count = await Project.countDocuments();
  const project = await Project.create({
    title: finalTitle,
    slug,
    summary: cleanString(req.body.summary ?? repoData.summary, 400),
    description: cleanString(req.body.description ?? repoData.description ?? 'No description provided in repository.', 10000),
    technologies: Array.isArray(req.body.technologies)
      ? [...new Set(req.body.technologies.map((t) => cleanString(t, 60)).filter(Boolean))]
      : repoData.technologies,
    features: Array.isArray(req.body.features)
      ? req.body.features.map((f) => cleanString(f, 300)).filter(Boolean)
      : repoData.features,
    role: cleanString(req.body.role || '', 120),
    contribution: cleanString(req.body.contribution || '', 3000),
    year: cleanString(req.body.year || (repoData.githubCreatedAt ? String(new Date(repoData.githubCreatedAt).getFullYear()) : ''), 20),
    category: cleanString(req.body.category || repoData.primaryLanguage || '', 80),
    thumbnail,
    images,
    githubLink: repoData.githubLink,
    githubRepositoryId: repoData.githubRepositoryId,
    githubOwner: repoData.githubOwner,
    githubRepositoryName: repoData.githubRepositoryName,
    githubTopics: repoData.topics,
    githubPrimaryLanguage: repoData.primaryLanguage,
    githubStars: repoData.githubStars,
    githubForks: repoData.githubForks,
    githubLicense: repoData.githubLicense,
    githubDefaultBranch: repoData.githubDefaultBranch,
    githubIsPrivate: repoData.githubIsPrivate,
    githubCreatedAt: repoData.githubCreatedAt,
    githubUpdatedAt: repoData.githubUpdatedAt,
    githubSyncedAt: new Date(),
    readmeContent: repoData.readmeContent,
    readmeSections: repoData.readmeSections,
    liveDemoLink: sanitizeUrl(req.body.liveDemoLink ?? repoData.liveDemoLink),
    displayOrder: count,
    isPublished: explicitPublish,
  });

  await logActivity({
    action: 'import',
    entityType: 'github',
    entityId: project._id,
    summary: `Imported GitHub repo ${repoData.githubOwner}/${repoData.githubRepositoryName} (${project.isPublished ? 'published' : 'draft'})`,
    adminEmail: req.admin.email,
  });

  if (project.isPublished) {
    emitPortfolioUpdate('projects', 'created', { id: project._id });
  }

  return res.status(201).json({
    success: true,
    item: project,
    imageWarnings: imageErrors,
    message: project.isPublished
      ? 'Project imported and published.'
      : 'Project imported as draft for review.',
  });
});

/**
 * POST /api/admin/github/sync/:projectId
 * Compares live GitHub data with stored project and updates ONLY admin-selected fields
 * (preserving manually edited fields and images unless explicitly approved).
 */
export const syncGitHubProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.projectId);
  if (!project) throw new ApiError(404, 'Project not found.');

  let owner = project.githubOwner;
  let repo = project.githubRepositoryName;
  if ((!owner || !repo) && project.githubLink) {
    const parsed = parseGitHubRepoUrl(project.githubLink);
    owner = parsed.owner;
    repo = parsed.repo;
  }
  if (!owner || !repo) {
    throw new ApiError(400, 'This project is not linked to a GitHub repository.');
  }

  const fresh = await fetchGitHubRepositoryData(owner, repo);

  // If mode !== 'apply', return field-by-field diff for admin approval
  const applyFields = Array.isArray(req.body.applyFields) ? req.body.applyFields : null;
  if (!applyFields) {
    const comparable = ['title', 'summary', 'description', 'technologies', 'features', 'liveDemoLink'];
    const manualSet = new Set(project.manuallyEditedFields || []);
    const diff = comparable.map((field) => {
      const currentVal = project[field];
      const incomingVal = fresh[field];
      const changed = JSON.stringify(currentVal) !== JSON.stringify(incomingVal);
      return {
        field,
        changed,
        manuallyEdited: manualSet.has(field),
        current: currentVal,
        incoming: incomingVal,
      };
    });

    return res.status(200).json({
      success: true,
      projectId: project._id,
      diff,
      metadata: {
        stars: fresh.githubStars,
        forks: fresh.githubForks,
        updatedAt: fresh.githubUpdatedAt,
        license: fresh.githubLicense,
        topics: fresh.topics,
        primaryLanguage: fresh.primaryLanguage,
        isPrivate: fresh.githubIsPrivate,
      },
      candidateImages: fresh.candidateImages,
    });
  }

  const allowedFields = new Set(['title', 'summary', 'description', 'technologies', 'features', 'liveDemoLink']);
  const updatedList = [];
  for (const field of applyFields) {
    if (!allowedFields.has(field)) continue;
    if (field === 'liveDemoLink') {
      project.liveDemoLink = sanitizeUrl(fresh.liveDemoLink);
    } else if (field === 'title') {
      project.title = cleanString(fresh.title, 160);
    } else if (field === 'summary') {
      project.summary = cleanString(fresh.summary, 400);
    } else if (field === 'description') {
      project.description = cleanString(fresh.description, 10000);
    } else if (field === 'technologies') {
      project.technologies = fresh.technologies;
    } else if (field === 'features') {
      project.features = fresh.features;
    }
    updatedList.push(field);
  }

  // Always refresh safe repository stats & README mirror
  project.githubRepositoryId = fresh.githubRepositoryId;
  project.githubOwner = fresh.githubOwner;
  project.githubRepositoryName = fresh.githubRepositoryName;
  project.githubTopics = fresh.topics;
  project.githubPrimaryLanguage = fresh.primaryLanguage;
  project.githubStars = fresh.githubStars;
  project.githubForks = fresh.githubForks;
  project.githubLicense = fresh.githubLicense;
  project.githubDefaultBranch = fresh.githubDefaultBranch;
  project.githubIsPrivate = fresh.githubIsPrivate;
  project.githubUpdatedAt = fresh.githubUpdatedAt;
  project.githubSyncedAt = new Date();
  project.readmeContent = fresh.readmeContent;
  project.readmeSections = fresh.readmeSections;
  if (fresh.githubIsPrivate) {
    project.isPublished = false;
  }

  // Remove synced fields from manuallyEditedFields only when explicitly overwritten
  project.manuallyEditedFields = (project.manuallyEditedFields || []).filter((f) => !updatedList.includes(f));
  await project.save();

  await logActivity({
    action: 'sync',
    entityType: 'github',
    entityId: project._id,
    summary: `Synced GitHub repo ${owner}/${repo} (${updatedList.length} fields updated)`,
    adminEmail: req.admin.email,
  });

  if (project.isPublished) {
    emitPortfolioUpdate('projects', 'updated', { id: project._id });
  }

  return res.status(200).json({
    success: true,
    item: project,
    updatedFields: updatedList,
    message: `Synchronized with ${owner}/${repo}.`,
  });
});


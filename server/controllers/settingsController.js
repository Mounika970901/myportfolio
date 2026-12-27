import { Settings, DEFAULT_THEME_CONFIG, DEFAULT_COPY } from '../models/Settings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanString, sanitizeUrl } from '../utils/sanitize.js';
import { cleanupUnreferencedAsset } from '../services/mediaService.js';
import { emitPortfolioUpdate } from '../sockets/socket.js';
import { logActivity } from '../services/activityService.js';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const ALLOWED_MODES = new Set(['system', 'dark', 'light']);
const ALLOWED_HEADING_FONTS = new Set(['Space Grotesk', 'Playfair Display', 'Manrope', 'DM Sans']);
const ALLOWED_BODY_FONTS = new Set(['Manrope', 'Inter', 'DM Sans']);
const ALLOWED_MONO_FONTS = new Set(['IBM Plex Mono', 'DM Mono']);

export async function getOrCreateSettings() {
  let settings = await Settings.findOne({ key: 'site' });
  if (!settings) {
    settings = await Settings.create({ key: 'site' });
  }
  return settings;
}

function normalizeFileRef(ref) {
  if (!ref || typeof ref !== 'object' || !ref.url) {
    return { mediaId: null, url: '', publicId: '', originalName: '', alt: '' };
  }
  return {
    mediaId: ref.mediaId || null,
    url: sanitizeUrl(ref.url),
    publicId: cleanString(ref.publicId || '', 255),
    originalName: cleanString(ref.originalName || '', 255),
    alt: cleanString(ref.alt || '', 255),
  };
}

function sanitizePalette(input, fallback) {
  const keys = ['bg', 'surface', 'textPrimary', 'textSecondary', 'accent', 'border'];
  const out = { ...fallback };
  if (input && typeof input === 'object') {
    for (const key of keys) {
      if (typeof input[key] === 'string' && HEX_RE.test(input[key].trim())) {
        out[key] = input[key].trim().toUpperCase();
      }
    }
  }
  return out;
}

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await getOrCreateSettings();
  res.status(200).json({ success: true, item: settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  const prevResumeId = settings.resumeFile?.publicId;
  const prevProfileId = settings.profileImage?.publicId;
  const data = req.body;

  const stringFields = [
    'fullName',
    'headline',
    'subheadline',
    'about',
    'availabilityLabel',
    'email',
    'phone',
    'location',
    'seoTitle',
    'seoDescription',
  ];
  for (const field of stringFields) {
    if (data[field] !== undefined) {
      settings[field] = cleanString(data[field], field === 'about' ? 5000 : 400);
    }
  }

  if (data.githubUrl !== undefined) settings.githubUrl = sanitizeUrl(data.githubUrl);
  if (data.linkedinUrl !== undefined) settings.linkedinUrl = sanitizeUrl(data.linkedinUrl);

  if (typeof data.accentColor === 'string' && HEX_RE.test(data.accentColor)) {
    settings.accentColor = data.accentColor.toUpperCase();
  }

  if (data.themeConfig && typeof data.themeConfig === 'object') {
    const tc = data.themeConfig;
    const prevTc = settings.themeConfig?.toObject?.() || DEFAULT_THEME_CONFIG;
    settings.themeConfig = {
      preset: cleanString(tc.preset || prevTc.preset || 'graphite-lime', 40),
      defaultMode: ALLOWED_MODES.has(tc.defaultMode) ? tc.defaultMode : prevTc.defaultMode || 'system',
      headingFont: ALLOWED_HEADING_FONTS.has(tc.headingFont) ? tc.headingFont : prevTc.headingFont || 'Space Grotesk',
      bodyFont: ALLOWED_BODY_FONTS.has(tc.bodyFont) ? tc.bodyFont : prevTc.bodyFont || 'Manrope',
      monoFont: ALLOWED_MONO_FONTS.has(tc.monoFont) ? tc.monoFont : prevTc.monoFont || 'IBM Plex Mono',
      dark: sanitizePalette(tc.dark, prevTc.dark || DEFAULT_THEME_CONFIG.dark),
      light: sanitizePalette(tc.light, prevTc.light || DEFAULT_THEME_CONFIG.light),
    };
    // Keep top-level accentColor aligned with dark accent
    if (settings.themeConfig.dark?.accent) {
      settings.accentColor = settings.themeConfig.dark.accent;
    }
    settings.markModified('themeConfig');
  }

  if (data.copy && typeof data.copy === 'object') {
    const prevCopy = settings.copy?.toObject?.() || DEFAULT_COPY;
    const nextCopy = { ...prevCopy };
    for (const key of Object.keys(DEFAULT_COPY)) {
      if (data.copy[key] !== undefined) {
        nextCopy[key] = cleanString(String(data.copy[key]), 400);
      }
    }
    settings.copy = nextCopy;
    settings.markModified('copy');
  }

  if (data.resumeFile !== undefined) {
    settings.resumeFile = normalizeFileRef(data.resumeFile);
  }
  if (data.profileImage !== undefined) {
    settings.profileImage = normalizeFileRef(data.profileImage);
  }

  if (Array.isArray(data.socialLinks)) {
    settings.socialLinks = data.socialLinks
      .map((s) => ({
        label: cleanString(s?.label || '', 60),
        url: sanitizeUrl(s?.url || ''),
      }))
      .filter((s) => s.label && s.url);
  }

  if (Array.isArray(data.skills)) {
    settings.skills = data.skills
      .map((group) => ({
        category: cleanString(group?.category || '', 80),
        items: Array.isArray(group?.items)
          ? group.items.map((i) => cleanString(i, 60)).filter(Boolean)
          : [],
      }))
      .filter((g) => g.category && g.items.length > 0);
  }

  if (Array.isArray(data.languages)) {
    settings.languages = data.languages
      .map((lang) => ({
        name: cleanString(lang?.name || '', 60),
        proficiency: cleanString(lang?.proficiency || '', 60),
      }))
      .filter((l) => l.name && l.proficiency);
  }

  await settings.save();

  if (prevResumeId && prevResumeId !== settings.resumeFile?.publicId) {
    cleanupUnreferencedAsset(prevResumeId, 'raw').catch(() => {});
  }
  if (prevProfileId && prevProfileId !== settings.profileImage?.publicId) {
    cleanupUnreferencedAsset(prevProfileId, 'image').catch(() => {});
  }

  await logActivity({
    action: 'update',
    entityType: 'settings',
    entityId: settings._id,
    summary: 'Updated portfolio settings, theme, or copy',
    adminEmail: req.admin.email,
  });

  emitPortfolioUpdate('settings', 'updated');
  res.status(200).json({ success: true, item: settings });
});

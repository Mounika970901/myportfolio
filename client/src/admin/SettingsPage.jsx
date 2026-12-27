import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Save,
  Loader2,
  Upload,
  Trash2,
  FileText,
  Plus,
  Palette,
  Type,
  AlignLeft,
  User,
  Image as ImageIcon,
  SlidersHorizontal,
  RotateCcw,
  Link2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { THEME_PRESETS, applyThemeTokens, getContrastInk, useTheme } from '../context/ThemeContext.jsx';
import { MediaPickerModal } from '../components/MediaPickerModal.jsx';
import { SOCIAL_PRESETS, normalizeSocialUrl, renderSocialIcon } from '../utils/socialLinks.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

const TABS = [
  { id: 'theme', label: 'Theme & Colors', icon: Palette },
  { id: 'fonts', label: 'Typography', icon: Type },
  { id: 'copy', label: 'All Page Text', icon: AlignLeft },
  { id: 'identity', label: 'Identity & Contact', icon: User },
  { id: 'social', label: 'Social Links', icon: Link2 },
  { id: 'assets', label: 'Resume & Portrait', icon: ImageIcon },
  { id: 'skills', label: 'Skills & Languages', icon: SlidersHorizontal },
];

const COLOR_FIELDS = [
  { key: 'bg', label: 'Background' },
  { key: 'surface', label: 'Surface / Panel' },
  { key: 'textPrimary', label: 'Primary Text' },
  { key: 'textSecondary', label: 'Secondary Text' },
  { key: 'accent', label: 'Accent Color' },
  { key: 'border', label: 'Border / Rule' },
];

const QUICK_ACCENTS = [
  '#D7FF64',
  '#B4D94B',
  '#5EEAD4',
  '#38BDF8',
  '#F5C451',
  '#FB7185',
  '#D47259',
  '#9A3B26',
];

const COPY_GROUPS = [
  {
    title: 'Hero & Buttons',
    fields: [
      { key: 'editionLabel', label: 'Top Edition Label' },
      { key: 'plateRoleLabel', label: 'Identity Plate Role Label' },
      { key: 'ctaWork', label: 'Primary CTA Button' },
      { key: 'ctaResume', label: 'Resume Button Label' },
      { key: 'ctaContact', label: 'Contact Button Label' },
    ],
  },
  {
    title: 'Section Headings & Descriptions',
    fields: [
      { key: 'aboutLabel', label: 'About Index Label' },
      { key: 'aboutHeading', label: 'About Heading' },
      { key: 'skillsLabel', label: 'Skills Index Label' },
      { key: 'skillsHeading', label: 'Skills Heading' },
      { key: 'skillsDescription', label: 'Skills Description', multiline: true },
      { key: 'projectsLabel', label: 'Projects Index Label' },
      { key: 'projectsHeading', label: 'Projects Heading' },
      { key: 'experienceLabel', label: 'Experience Index Label' },
      { key: 'experienceHeading', label: 'Experience Heading' },
      { key: 'experienceDescription', label: 'Experience Description', multiline: true },
      { key: 'educationLabel', label: 'Education Index Label' },
      { key: 'educationHeading', label: 'Education Heading' },
      { key: 'educationDescription', label: 'Education Description', multiline: true },
      { key: 'certificationsLabel', label: 'Certifications Index Label' },
      { key: 'certificationsHeading', label: 'Certifications Heading' },
      { key: 'languagesLabel', label: 'Languages Index Label' },
    ],
  },
  {
    title: 'Contact & Footer',
    fields: [
      { key: 'contactLabel', label: 'Contact Index Label' },
      { key: 'contactHeading', label: 'Contact Closing Headline (new lines = stacked)', multiline: true },
      { key: 'contactDescription', label: 'Contact Description', multiline: true },
      { key: 'contactSubmitLabel', label: 'Contact Submit Button' },
      { key: 'footerTagline', label: 'Footer Tagline' },
    ],
  },
];

const HEADING_FONTS = ['Space Grotesk', 'Playfair Display', 'Manrope', 'DM Sans'];
const BODY_FONTS = ['Manrope', 'Inter', 'DM Sans'];
const MONO_FONTS = ['IBM Plex Mono', 'DM Mono'];
const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

const inputCls =
  'mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none';
const labelCls = 'block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]';

function normalizeHexDraft(raw) {
  const cleaned = String(raw || '').trim().toUpperCase();
  if (!cleaned) return '';
  if (/^[0-9A-F]{6}$/.test(cleaned)) return `#${cleaned}`;
  return cleaned;
}

export function SettingsPage() {
  const toast = useToast();
  const { mode, setMode, syncThemeConfig } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const validTabIds = new Set(TABS.map((t) => t.id));
  const paramTab = searchParams.get('tab');
  const [tab, setTabState] = useState(validTabIds.has(paramTab) ? paramTab : 'theme');
  const [pickerMode, setPickerMode] = useState(null);
  const [uploadingField, setUploadingField] = useState(null);

  const setTab = (nextTab) => {
    setTabState(nextTab);
    if (nextTab === 'theme') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
  };

  useEffect(() => {
    const requested = searchParams.get('tab');
    const resolved = validTabIds.has(requested) ? requested : 'theme';
    setTabState(resolved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useDocumentMeta({ title: 'Theme & Settings — Studio CMS' });

  useEffect(() => {
    let active = true;
    api
      .get('/admin/settings')
      .then((res) => {
        if (!active) return;
        const item = res.data?.item;
        if (item) {
          setForm({
            ...item,
            themeConfig: {
              ...THEME_PRESETS['graphite-lime'],
              ...(item.themeConfig || {}),
              dark: { ...THEME_PRESETS['graphite-lime'].dark, ...(item.themeConfig?.dark || {}) },
              light: { ...THEME_PRESETS['graphite-lime'].light, ...(item.themeConfig?.light || {}) },
            },
            copy: item.copy || {},
          });
        }
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Failed to load settings.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply live CSS preview cleanly via effect (never inside a React state updater!)
  useEffect(() => {
    if (!form?.themeConfig) return;
    applyThemeTokens(mode, form.themeConfig);
  }, [form?.themeConfig, mode]);

  const updateThemeField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      themeConfig: { ...prev.themeConfig, preset: 'custom', [key]: value },
    }));
  };

  const updatePaletteColor = (paletteMode, colorKey, rawValue) => {
    const value = normalizeHexDraft(rawValue);
    setForm((prev) => ({
      ...prev,
      ...(paletteMode === 'dark' && colorKey === 'accent' && HEX_RE.test(value)
        ? { accentColor: value }
        : {}),
      themeConfig: {
        ...prev.themeConfig,
        preset: 'custom',
        [paletteMode]: {
          ...prev.themeConfig[paletteMode],
          [colorKey]: value,
        },
      },
    }));
    // Immediately switch view to the palette being edited so the user sees the color change live
    if (HEX_RE.test(value) && mode !== paletteMode) {
      setMode(paletteMode);
    }
  };

  const applyPreset = (presetKey) => {
    const preset = THEME_PRESETS[presetKey];
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      accentColor: preset.dark.accent,
      themeConfig: {
        ...prev.themeConfig,
        preset: presetKey,
        headingFont: preset.headingFont,
        bodyFont: preset.bodyFont,
        monoFont: preset.monoFont,
        dark: { ...preset.dark },
        light: { ...preset.light },
      },
    }));
    toast.info(`Previewing "${preset.label}" — click Save Changes to publish.`);
  };

  const updateCopy = (key, value) => {
    setForm((prev) => ({
      ...prev,
      copy: { ...(prev.copy || {}), [key]: value },
    }));
  };

  const persistAssetRef = async (field, ref, successMsg) => {
    const res = await api.put('/admin/settings', { [field]: ref });
    const savedRef = res.data?.item?.[field] ?? ref;
    setForm((prev) => (prev ? { ...prev, [field]: savedRef } : prev));
    if (successMsg) toast.success(successMsg);
  };

  const handleDirectUpload = async (file, field) => {
    if (!file) return;
    const category = field === 'resumeFile' ? 'resume' : 'profile';
    setUploadingField(field);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', category);
      formData.append(
        'altText',
        field === 'resumeFile'
          ? 'Resume PDF'
          : form?.profileImage?.alt || form?.fullName || 'Profile portrait'
      );

      const uploadRes = await api.post('/admin/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const media = uploadRes.data?.item;
      if (!media) throw new Error('No media returned from server.');

      const nextRef = {
        mediaId: media._id,
        url: media.imageUrl,
        publicId: media.publicId,
        originalName: media.originalName,
        alt:
          field === 'resumeFile'
            ? 'Resume PDF'
            : form?.profileImage?.alt || form?.fullName || 'Profile portrait',
      };

      await persistAssetRef(
        field,
        nextRef,
        field === 'resumeFile'
          ? uploadRes.data?.reused
            ? 'Existing resume PDF linked & published to MongoDB.'
            : 'Resume PDF saved to MongoDB & published live.'
          : uploadRes.data?.reused
            ? 'Existing photo linked & published to the hero.'
            : 'Person photo saved to MongoDB & published live!'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Upload failed. Please try a JPG, PNG, WEBP, or PDF file.'));
    } finally {
      setUploadingField(null);
    }
  };

  const handleRemoveAsset = async (field) => {
    const emptyRef = { mediaId: null, url: '', publicId: '', originalName: '', alt: '' };
    setUploadingField(field);
    try {
      await persistAssetRef(
        field,
        emptyRef,
        field === 'resumeFile' ? 'Resume removed from portfolio.' : 'Person photo removed — showing Digital Identity Plate.'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not remove asset.'));
    } finally {
      setUploadingField(null);
    }
  };

  const renderPersonPhotoCard = () => {
    const isUploading = uploadingField === 'profileImage';
    const hasPhoto = Boolean(form.profileImage?.url);
    return (
      <section className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="font-heading text-lg font-semibold">Person / Profile Photo</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Stored directly in MongoDB GridFS (JPG, PNG, or WEBP). Shown on the Hero Identity Plate immediately.
            </p>
          </div>
          {hasPhoto && (
            <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
              Live in MongoDB
            </span>
          )}
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="relative h-44 w-36 shrink-0 overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-paper)]">
            {hasPhoto ? (
              <img
                src={form.profileImage.url}
                alt={form.profileImage.alt || form.fullName || 'Profile portrait'}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-[var(--text-secondary)]">
                <User className="h-8 w-8 opacity-60" />
                <span className="font-mono-meta text-[9px] uppercase tracking-[0.14em]">
                  Identity Plate Active
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                className={`inline-flex cursor-pointer items-center gap-2 bg-[var(--accent)] px-4 py-2.5 font-mono-meta text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 ${
                  isUploading ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>{isUploading ? 'Saving...' : hasPhoto ? 'Replace Photo' : 'Upload Photo'}</span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    handleDirectUpload(file, 'profileImage');
                  }}
                />
              </label>

              <button
                type="button"
                disabled={isUploading}
                onClick={() => setPickerMode('profile')}
                className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
              >
                <ImageIcon className="h-3.5 w-3.5" /> Choose from Library
              </button>

              {hasPhoto && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => handleRemoveAsset('profileImage')}
                  className="inline-flex items-center gap-1.5 border border-red-500/40 px-3 py-2.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-red-400 hover:border-red-400 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>

            {hasPhoto && (
              <p className="truncate font-mono-meta text-[10px] text-[var(--text-secondary)]">
                File: {form.profileImage.originalName || form.profileImage.url}
              </p>
            )}

            <div className="max-w-md">
              <label className={labelCls}>Photo Alt Text (Accessibility)</label>
              <input
                value={form.profileImage?.alt || ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    profileImage: { ...(prev.profileImage || {}), alt: e.target.value },
                  }))
                }
                placeholder={form.fullName || 'Peethani Mounika portrait'}
                className={inputCls}
              />
            </div>
          </div>
        </div>
      </section>
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;

    // Validate all hex color inputs with a clear toast instead of silent browser block
    for (const pal of ['dark', 'light']) {
      for (const { key, label } of COLOR_FIELDS) {
        const val = form.themeConfig?.[pal]?.[key] || '';
        if (!HEX_RE.test(val)) {
          setTab('theme');
          toast.error(`Invalid hex color for ${pal} ${label}: "${val}". Use 6-digit hex like #D7FF64.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        accentColor: form.themeConfig?.dark?.accent || form.accentColor,
        githubUrl: normalizeSocialUrl(form.githubUrl),
        linkedinUrl: normalizeSocialUrl(form.linkedinUrl),
        socialLinks: (form.socialLinks || [])
          .map((s) => ({
            label: String(s?.label || '').trim(),
            url: normalizeSocialUrl(s?.url || ''),
          }))
          .filter((s) => s.label && s.url),
      };
      const res = await api.put('/admin/settings', payload);
      const saved = res.data?.item;
      if (saved) {
        setForm({
          ...saved,
          themeConfig: {
            ...THEME_PRESETS['graphite-lime'],
            ...(saved.themeConfig || {}),
            dark: { ...THEME_PRESETS['graphite-lime'].dark, ...(saved.themeConfig?.dark || {}) },
            light: { ...THEME_PRESETS['graphite-lime'].light, ...(saved.themeConfig?.light || {}) },
          },
          copy: saved.copy || {},
        });
        if (saved.themeConfig) {
          syncThemeConfig(saved.themeConfig);
          applyThemeTokens(mode, saved.themeConfig);
        }
      }
      toast.success('Theme, colors, copy, and settings saved & synced live!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return <p className="py-12 font-mono-meta text-xs text-[var(--text-secondary)]">Loading settings…</p>;
  }

  const updateSkillGroup = (idx, field, value) => {
    const next = [...(form.skills || [])];
    if (field === 'items') {
      next[idx] = {
        ...next[idx],
        items: value.split(',').map((s) => s.trim()).filter(Boolean),
      };
    } else {
      next[idx] = { ...next[idx], [field]: value };
    }
    setForm({ ...form, skills: next });
  };

  const updateLanguage = (idx, field, value) => {
    const next = [...(form.languages || [])];
    next[idx] = { ...next[idx], [field]: value };
    setForm({ ...form, languages: next });
  };

  const addSocialLink = (presetLabel = '') => {
    setForm((prev) => ({
      ...prev,
      socialLinks: [...(prev.socialLinks || []), { label: presetLabel, url: '' }],
    }));
  };

  const updateSocialLink = (idx, field, value) => {
    const next = [...(form.socialLinks || [])];
    next[idx] = { ...next[idx], [field]: value };
    setForm({ ...form, socialLinks: next });
  };

  const moveSocialLink = (idx, dir) => {
    const next = [...(form.socialLinks || [])];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setForm({ ...form, socialLinks: next });
  };

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
            Live Design Control
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Theme, Colors &amp; Settings
          </h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[var(--accent)] px-6 py-2.5 font-mono-meta text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Publishing...' : 'Save Changes'}
        </button>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 border px-3.5 py-2 font-mono-meta text-[10px] uppercase tracking-[0.16em] transition-colors ${
              tab === id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: THEME & COLORS */}
      {tab === 'theme' && (
        <div className="space-y-6">
          {/* Quick Presets */}
          <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <h2 className="font-heading text-lg font-semibold">Theme Presets</h2>
              <button
                type="button"
                onClick={() => applyPreset('graphite-lime')}
                className="inline-flex items-center gap-1.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <RotateCcw className="h-3 w-3" /> Reset Default
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(THEME_PRESETS).map(([key, preset]) => {
                const isActive = form.themeConfig?.preset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`flex flex-col border p-3.5 text-left transition-colors ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex gap-1.5">
                      {[preset.dark.bg, preset.dark.surface, preset.dark.accent, preset.light.bg, preset.light.accent].map(
                        (hex, i) => (
                          <span
                            key={i}
                            className="h-5 flex-1 border border-black/20"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                    <p className="mt-3 text-xs font-medium text-[var(--text-primary)]">{preset.label}</p>
                    <p className="font-mono-meta text-[10px] text-[var(--text-secondary)]">{preset.headingFont}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Default mode */}
          <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-heading text-lg font-semibold">Default Theme Mode (First Visit)</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Active preview mode: <strong className="uppercase text-[var(--accent)]">{mode}</strong>
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {['system', 'dark', 'light'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    updateThemeField('defaultMode', m);
                    if (m === 'dark' || m === 'light') {
                      setMode(m);
                    }
                  }}
                  className={`border px-4 py-2 font-mono-meta text-[11px] uppercase tracking-[0.16em] ${
                    form.themeConfig?.defaultMode === m
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-secondary)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </section>

          {/* Dual Palette Editors with live inline preview card */}
          <div className="grid gap-6 lg:grid-cols-2">
            {['dark', 'light'].map((palKey) => {
              const pal = form.themeConfig?.[palKey] || THEME_PRESETS['graphite-lime'][palKey];
              const isViewing = mode === palKey;
              return (
                <section
                  key={palKey}
                  className={`border bg-[var(--bg-surface)] p-6 ${
                    isViewing ? 'border-[var(--accent)]' : 'border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                    <h2 className="font-heading text-lg font-semibold capitalize">
                      {palKey} Theme Palette
                      {isViewing && (
                        <span className="ml-2 font-mono-meta text-[9px] uppercase tracking-[0.16em] text-[var(--accent)]">
                          (Active)
                        </span>
                      )}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMode(palKey)}
                      className="font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--accent)] underline underline-offset-4"
                    >
                      Preview {palKey}
                    </button>
                  </div>

                  {/* Live mini preview inside the palette card */}
                  <div
                    className="mt-4 border p-4"
                    style={{
                      backgroundColor: HEX_RE.test(pal.bg) ? pal.bg : undefined,
                      borderColor: HEX_RE.test(pal.border) ? pal.border : undefined,
                    }}
                  >
                    <div
                      className="flex items-center justify-between border p-3"
                      style={{
                        backgroundColor: HEX_RE.test(pal.surface) ? pal.surface : undefined,
                        borderColor: HEX_RE.test(pal.border) ? pal.border : undefined,
                      }}
                    >
                      <div>
                        <p
                          className="font-heading text-sm font-semibold"
                          style={{ color: HEX_RE.test(pal.textPrimary) ? pal.textPrimary : undefined }}
                        >
                          Peethani Mounika
                        </p>
                        <p
                          className="font-mono-meta text-[10px]"
                          style={{ color: HEX_RE.test(pal.textSecondary) ? pal.textSecondary : undefined }}
                        >
                          Live {palKey} swatch preview
                        </p>
                      </div>
                      <span
                        className="px-3 py-1 font-mono-meta text-[10px] font-medium uppercase"
                        style={{
                          backgroundColor: HEX_RE.test(pal.accent) ? pal.accent : undefined,
                          color: HEX_RE.test(pal.accent) ? getContrastInk(pal.accent) : undefined,
                        }}
                      >
                        CTA
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {COLOR_FIELDS.map(({ key, label }) => {
                      const hex = pal[key] || '#000000';
                      const valid = HEX_RE.test(hex);
                      return (
                        <div key={key}>
                          <label className={labelCls}>{label}</label>
                          <div className="mt-1.5 flex items-center gap-2">
                            <input
                              type="color"
                              aria-label={`${palKey} ${label} color picker`}
                              value={valid ? hex : '#000000'}
                              onInput={(e) => updatePaletteColor(palKey, key, e.target.value)}
                              onChange={(e) => updatePaletteColor(palKey, key, e.target.value)}
                              className="h-9 w-11 shrink-0 cursor-pointer border border-[var(--border-strong)] bg-transparent p-0.5"
                            />
                            <input
                              type="text"
                              aria-label={`${palKey} ${label} hex value`}
                              value={hex}
                              onChange={(e) => updatePaletteColor(palKey, key, e.target.value)}
                              placeholder="#D7FF64"
                              className={`w-full border bg-[var(--bg-paper)] px-2.5 py-2 font-mono-meta text-xs uppercase text-[var(--text-primary)] ${
                                valid ? 'border-[var(--border-strong)]' : 'border-red-500'
                              }`}
                            />
                          </div>
                          {key === 'accent' && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {QUICK_ACCENTS.map((sw) => (
                                <button
                                  key={sw}
                                  type="button"
                                  title={`Set accent to ${sw}`}
                                  onClick={() => updatePaletteColor(palKey, 'accent', sw)}
                                  className={`h-4 w-4 border transition-transform hover:scale-110 ${
                                    hex.toUpperCase() === sw
                                      ? 'border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]'
                                      : 'border-black/25'
                                  }`}
                                  style={{ backgroundColor: sw }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: TYPOGRAPHY */}
      {tab === 'fonts' && (
        <section className="space-y-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <h2 className="border-b border-[var(--border-hairline)] pb-3 font-heading text-lg font-semibold">
            Font Families
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <label className={labelCls}>Heading Font</label>
              <select
                value={form.themeConfig?.headingFont || 'Space Grotesk'}
                onChange={(e) => updateThemeField('headingFont', e.target.value)}
                className={inputCls}
              >
                {HEADING_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Body Font</label>
              <select
                value={form.themeConfig?.bodyFont || 'Manrope'}
                onChange={(e) => updateThemeField('bodyFont', e.target.value)}
                className={inputCls}
              >
                {BODY_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Technical / Mono Font</label>
              <select
                value={form.themeConfig?.monoFont || 'IBM Plex Mono'}
                onChange={(e) => updateThemeField('monoFont', e.target.value)}
                className={inputCls}
              >
                {MONO_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>

          <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-6">
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
              Live Typography Specimen
            </p>
            <p className="mt-3 font-heading text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              {form.fullName || 'Peethani Mounika'}
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {form.headline}
            </p>
          </div>
        </section>
      )}

      {/* TAB 3: ALL PAGE COPY */}
      {tab === 'copy' && (
        <div className="space-y-6">
          {COPY_GROUPS.map((group) => (
            <section
              key={group.title}
              className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
            >
              <h2 className="border-b border-[var(--border-hairline)] pb-3 font-heading text-lg font-semibold">
                {group.title}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((f) => (
                  <div key={f.key} className={f.multiline ? 'sm:col-span-2' : ''}>
                    <label className={labelCls}>{f.label}</label>
                    {f.multiline ? (
                      <textarea
                        rows={3}
                        value={form.copy?.[f.key] ?? ''}
                        onChange={(e) => updateCopy(f.key, e.target.value)}
                        className={inputCls}
                      />
                    ) : (
                      <input
                        value={form.copy?.[f.key] ?? ''}
                        onChange={(e) => updateCopy(f.key, e.target.value)}
                        className={inputCls}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 4: IDENTITY & CONTACT */}
      {tab === 'identity' && (
        <div className="space-y-6">
          {renderPersonPhotoCard()}

          <section className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <h2 className="border-b border-[var(--border-hairline)] pb-3 font-heading text-lg font-semibold">
              Identity &amp; Core Copy
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Full Name</label>
                <input value={form.fullName || ''} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Availability Label</label>
                <input value={form.availabilityLabel || ''} onChange={(e) => setForm({ ...form, availabilityLabel: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Hero Headline</label>
              <input value={form.headline || ''} onChange={(e) => setForm({ ...form, headline: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Hero Subheadline</label>
              <input value={form.subheadline || ''} onChange={(e) => setForm({ ...form, subheadline: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>About Description (blank line = new paragraph)</label>
              <textarea rows={5} value={form.about || ''} onChange={(e) => setForm({ ...form, about: e.target.value })} className={inputCls} />
            </div>
          </section>

          <section className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <h2 className="border-b border-[var(--border-hairline)] pb-3 font-heading text-lg font-semibold">
              Contact, Social &amp; SEO
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Email</label>
                <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Phone</label>
                <input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Location</label>
                <input value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>GitHub Profile URL</label>
                <input type="url" value={form.githubUrl || ''} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/username" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>LinkedIn Profile URL</label>
                <input type="url" value={form.linkedinUrl || ''} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/username" className={inputCls} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>SEO Title</label>
                <input value={form.seoTitle || ''} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>SEO Description</label>
                <input value={form.seoDescription || ''} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className={inputCls} />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB: SOCIAL LINKS */}
      {tab === 'social' && (
        <div className="space-y-6">
          <section className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h2 className="font-heading text-lg font-semibold">Social Media &amp; Coding Profiles</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Add GitHub, LinkedIn, LeetCode, HackerRank, CodeChef, X, Instagram, YouTube, or any custom link. Buttons automatically display in your Hero, Contact, and Footer with matching icons.
                </p>
              </div>
              <button
                type="button"
                onClick={() => addSocialLink('')}
                className="inline-flex items-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 font-mono-meta text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ink)]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Custom Link
              </button>
            </div>

            {/* Quick-add preset buttons */}
            <div>
              <p className={labelCls}>Quick Add Platform</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SOCIAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => addSocialLink(preset.label)}
                    className="inline-flex items-center gap-1.5 border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {renderSocialIcon(preset.label, '', 'h-3.5 w-3.5')}
                    <span>+ {preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Legacy primary fields kept synced */}
            <div className="grid gap-4 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Primary GitHub URL</label>
                <input
                  type="url"
                  value={form.githubUrl || ''}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  placeholder="https://github.com/username"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Primary LinkedIn URL</label>
                <input
                  type="url"
                  value={form.linkedinUrl || ''}
                  onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                  className={inputCls}
                />
              </div>
            </div>

            {/* Dynamic links list */}
            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
              <p className={labelCls}>Additional Profile Links ({(form.socialLinks || []).length})</p>
              {(form.socialLinks || []).length === 0 ? (
                <p className="border border-dashed border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
                  No extra links added yet. Click any platform above (like <strong>+ LeetCode</strong>) to add it, then click <strong>Save Changes</strong>.
                </p>
              ) : (
                (form.socialLinks || []).map((link, idx) => {
                  const preset = SOCIAL_PRESETS.find(
                    (p) => p.label.toLowerCase() === (link.label || '').toLowerCase()
                  );
                  return (
                    <div
                      key={idx}
                      className="grid gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="flex items-center gap-2 sm:col-span-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent)]">
                          {renderSocialIcon(link.label, link.url, 'h-4 w-4')}
                        </span>
                        <input
                          value={link.label || ''}
                          onChange={(e) => updateSocialLink(idx, 'label', e.target.value)}
                          placeholder="Label (e.g. LeetCode)"
                          className="w-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                      <input
                        value={link.url || ''}
                        onChange={(e) => updateSocialLink(idx, 'url', e.target.value)}
                        placeholder={preset?.placeholder || 'https://example.com/your-profile'}
                        className="border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none sm:col-span-6"
                      />
                      <div className="flex items-center justify-end gap-1 sm:col-span-2">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSocialLink(idx, -1)}
                          className="border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)] disabled:opacity-30"
                          aria-label="Move link up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === (form.socialLinks || []).length - 1}
                          onClick={() => moveSocialLink(idx, 1)}
                          className="border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)] disabled:opacity-30"
                          aria-label="Move link down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              socialLinks: form.socialLinks.filter((_, i) => i !== idx),
                            })
                          }
                          className="border border-[var(--border-hairline)] p-1.5 text-red-400 hover:border-red-400"
                          aria-label="Remove social link"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: ASSETS */}
      {tab === 'assets' && (
        <div className="space-y-6">
          {renderPersonPhotoCard()}

          <section className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h2 className="font-heading text-lg font-semibold">Resume PDF</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Stored directly in MongoDB GridFS. Used by the Download Resume button on the hero.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  className={`inline-flex cursor-pointer items-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 font-mono-meta text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-ink)] ${
                    uploadingField === 'resumeFile' ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  {uploadingField === 'resumeFile' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingField === 'resumeFile' ? 'Saving...' : form.resumeFile?.url ? 'Replace PDF' : 'Upload PDF'}
                  <input
                    type="file"
                    className="hidden"
                    accept="application/pdf"
                    disabled={uploadingField === 'resumeFile'}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      handleDirectUpload(file, 'resumeFile');
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setPickerMode('resume')}
                  className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  Library
                </button>
              </div>
            </div>

            {form.resumeFile?.url ? (
              <div className="flex items-center gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-3">
                <FileText className="h-5 w-5 text-[var(--accent)]" />
                <a href={form.resumeFile.url} target="_blank" rel="noopener noreferrer" className="flex-1 truncate text-xs underline">
                  {form.resumeFile.originalName || 'resume.pdf'}
                </a>
                <button
                  type="button"
                  disabled={uploadingField === 'resumeFile'}
                  onClick={() => handleRemoveAsset('resumeFile')}
                  className="text-red-400 disabled:opacity-50"
                  aria-label="Remove resume PDF"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">No resume PDF uploaded yet.</p>
            )}
          </section>
        </div>
      )}

      {/* TAB 6: SKILLS & LANGUAGES */}
      {tab === 'skills' && (
        <div className="space-y-6">
          <section className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h2 className="font-heading text-lg font-semibold">Skills Groups</h2>
              <button
                type="button"
                onClick={() => setForm({ ...form, skills: [...(form.skills || []), { category: 'New Category', items: [] }] })}
                className="inline-flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Group
              </button>
            </div>
            {(form.skills || []).map((group, idx) => (
              <div key={idx} className="grid gap-3 sm:grid-cols-12 sm:items-center">
                <input
                  value={group.category}
                  onChange={(e) => updateSkillGroup(idx, 'category', e.target.value)}
                  className="border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-xs font-medium sm:col-span-4"
                />
                <input
                  value={(group.items || []).join(', ')}
                  onChange={(e) => updateSkillGroup(idx, 'items', e.target.value)}
                  placeholder="Comma-separated skills"
                  className="border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-xs sm:col-span-7"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, skills: form.skills.filter((_, i) => i !== idx) })}
                  className="p-2 text-red-400 sm:col-span-1"
                  aria-label="Remove group"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>

          <section className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h2 className="font-heading text-lg font-semibold">Languages</h2>
              <button
                type="button"
                onClick={() => setForm({ ...form, languages: [...(form.languages || []), { name: '', proficiency: '' }] })}
                className="inline-flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Language
              </button>
            </div>
            {(form.languages || []).map((lang, idx) => (
              <div key={idx} className="grid gap-3 sm:grid-cols-12 sm:items-center">
                <input
                  value={lang.name}
                  onChange={(e) => updateLanguage(idx, 'name', e.target.value)}
                  placeholder="Language"
                  className="border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-xs sm:col-span-5"
                />
                <input
                  value={lang.proficiency}
                  onChange={(e) => updateLanguage(idx, 'proficiency', e.target.value)}
                  placeholder="Proficiency"
                  className="border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-xs sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, languages: form.languages.filter((_, i) => i !== idx) })}
                  className="p-2 text-red-400 sm:col-span-1"
                  aria-label="Remove language"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerMode)}
        onClose={() => setPickerMode(null)}
        defaultCategory={pickerMode === 'resume' ? 'resume' : 'profile'}
        acceptPdf={pickerMode === 'resume'}
        onSelect={async (media) => {
          const isResume = pickerMode === 'resume';
          const field = isResume ? 'resumeFile' : 'profileImage';
          const nextRef = {
            mediaId: media._id,
            url: media.imageUrl,
            publicId: media.publicId,
            originalName: media.originalName,
            alt: isResume ? 'Resume PDF' : form.profileImage?.alt || form.fullName || 'Profile portrait',
          };
          setForm((prev) => ({ ...prev, [field]: nextRef }));
          try {
            await persistAssetRef(
              field,
              nextRef,
              isResume ? 'Resume PDF linked & published live.' : 'Person photo linked & published live!'
            );
          } catch (err) {
            toast.error(getApiErrorMessage(err, 'Selected asset could not be saved.'));
          }
        }}
      />
    </form>
  );
}

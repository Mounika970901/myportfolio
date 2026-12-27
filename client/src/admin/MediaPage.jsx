import { useCallback, useEffect, useState } from 'react';
import { Upload, Trash2, Copy, FileText, Loader2, ExternalLink, UserCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { MEDIA_CATEGORY_LABELS, formatBytes, formatDate } from '../utils/formatters.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

export function MediaPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [filterCat, setFilterCat] = useState('');
  const [uploadCat, setUploadCat] = useState('project_screenshot');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [activeProfileUrl, setActiveProfileUrl] = useState('');
  const [settingProfileId, setSettingProfileId] = useState(null);

  useDocumentMeta({ title: 'Media Library — Portfolio CMS' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 80 };
      if (filterCat) params.category = filterCat;
      const [mediaRes, settingsRes] = await Promise.all([
        api.get('/admin/media', { params }),
        api.get('/admin/settings'),
      ]);
      setItems(mediaRes.data?.items || []);
      setActiveProfileUrl(settingsRes.data?.item?.profileImage?.url || '');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load media library.'));
    } finally {
      setLoading(false);
    }
  }, [filterCat, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', uploadCat);
      fd.append('altText', file.name.replace(/\.[^.]+$/, ''));
      const res = await api.post('/admin/media/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast[res.data?.reused ? 'info' : 'success'](res.data?.message || 'Uploaded.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const copyUrl = async (url) => {
    try {
      const fullUrl = url.startsWith('/') ? `${window.location.origin}${url}` : url;
      await navigator.clipboard.writeText(fullUrl);
      toast.success('Media URL copied.');
    } catch {
      toast.error('Copy failed.');
    }
  };

  const setAsProfilePhoto = async (item) => {
    setSettingProfileId(item._id);
    try {
      await api.put('/admin/settings', {
        profileImage: {
          mediaId: item._id,
          url: item.imageUrl,
          publicId: item.publicId,
          originalName: item.originalName,
          alt: item.altText || 'Peethani Mounika',
        },
      });
      setActiveProfileUrl(item.imageUrl);
      toast.success('Set as active Profile Photo on the Hero section!');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not set profile photo.'));
    } finally {
      setSettingProfileId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/media/${deleteTarget._id}`);
      toast.success('Asset removed from MongoDB.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
            MongoDB GridFS Storage
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Media Library
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={uploadCat}
            onChange={(e) => setUploadCat(e.target.value)}
            className="border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
          >
            {Object.entries(MEDIA_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 bg-[var(--bg-ink)] px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[var(--accent)]">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? 'Uploading...' : 'Upload Asset'}
            <input
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterCat('')}
          className={`border px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] ${
            filterCat === ''
              ? 'border-[var(--bg-ink)] bg-[var(--bg-ink)] text-white'
              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
          }`}
        >
          All
        </button>
        {Object.entries(MEDIA_CATEGORY_LABELS).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterCat(k)}
            className={`border px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] ${
              filterCat === k
                ? 'border-[var(--bg-ink)] bg-[var(--bg-ink)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-12 text-sm text-[var(--text-muted)]">Loading media assets…</p>
      ) : items.length === 0 ? (
        <div className="mt-8 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 text-center text-sm text-[var(--text-muted)]">
          No assets in this category yet. Upload images (JPG, PNG, WEBP) or PDFs to store them directly in MongoDB.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <article key={item._id} className="flex flex-col border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)]">
                {item.resourceType === 'raw' ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
                    <FileText className="h-9 w-9" />
                    <span className="font-mono-meta text-[10px] uppercase">PDF Document</span>
                  </div>
                ) : (
                  <img
                    src={item.imageUrl}
                    alt={item.altText || item.originalName}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                {item.imageUrl === activeProfileUrl && activeProfileUrl ? (
                  <span className="absolute left-2 top-2 bg-[var(--accent)] px-2 py-0.5 font-mono-meta text-[9px] font-medium uppercase text-[var(--accent-ink)]">
                    Active Profile
                  </span>
                ) : (
                  item.refCount > 0 && (
                    <span className="absolute left-2 top-2 bg-[var(--bg-ink)]/85 px-2 py-0.5 font-mono-meta text-[9px] uppercase text-white">
                      In use ({item.refCount})
                    </span>
                  )
                )}
              </div>
              <div className="flex flex-1 flex-col p-3.5">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">{item.originalName}</p>
                <p className="mt-0.5 font-mono-meta text-[10px] text-[var(--text-muted)]">
                  {MEDIA_CATEGORY_LABELS[item.category] || item.category} · {formatBytes(item.bytes)}
                </p>
                <p className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                  {formatDate(item.uploadedAt)}
                </p>
                <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                  {item.resourceType === 'image' ? (
                    <button
                      type="button"
                      disabled={item.imageUrl === activeProfileUrl || settingProfileId === item._id}
                      onClick={() => setAsProfilePhoto(item)}
                      className={`inline-flex items-center gap-1 border px-2 py-1 font-mono-meta text-[9px] uppercase tracking-[0.12em] transition-colors ${
                        item.imageUrl === activeProfileUrl
                          ? 'border-[var(--accent)] text-[var(--accent)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                      } disabled:opacity-60`}
                    >
                      <UserCheck className="h-3 w-3" />
                      {item.imageUrl === activeProfileUrl
                        ? 'Profile'
                        : settingProfileId === item._id
                          ? 'Setting...'
                          : 'Set Profile'}
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyUrl(item.imageUrl)}
                    title="Copy URL"
                    className="border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={item.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open asset"
                    className="border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    disabled={item.refCount > 0}
                    onClick={() => setDeleteTarget(item)}
                    title={item.refCount > 0 ? 'Remove references before deleting' : 'Delete asset'}
                    className="border border-[var(--border-hairline)] p-1.5 text-[var(--accent)] hover:bg-[#fdf6f4] disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete media asset?"
        message={`Permanently remove "${deleteTarget?.originalName}" from MongoDB?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}


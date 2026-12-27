import { useCallback, useEffect, useState } from 'react';
import { Upload, X, FileText, Check, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { MEDIA_CATEGORY_LABELS, formatBytes } from '../utils/formatters.js';

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  defaultCategory = 'other',
  acceptPdf = false,
  multiple = false,
  title = 'Select or Upload Media',
}) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [uploadCategory, setUploadCategory] = useState(defaultCategory);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 60 };
      if (categoryFilter) params.category = categoryFilter;
      if (!acceptPdf) params.resourceType = 'image';
      const res = await api.get('/admin/media', { params });
      setItems(res.data?.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load media library.'));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, acceptPdf, toast]);

  useEffect(() => {
    if (open) {
      setUploadCategory(defaultCategory);
      setSelectedIds(new Set());
      fetchMedia();
    }
  }, [open, defaultCategory, fetchMedia]);

  if (!open) return null;

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', uploadCategory);
      formData.append('altText', file.name.replace(/\.[^.]+$/, ''));

      const res = await api.post('/admin/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const item = res.data?.item;
      if (res.data?.reused) {
        toast.info('Identical file already exists — reused existing URL.');
      } else {
        toast.success('Saved directly to MongoDB.');
      }
      await fetchMedia();
      if (item && !multiple) {
        onSelect(item);
        onClose();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const toggleItem = (item) => {
    if (!multiple) {
      onSelect(item);
      onClose();
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(item._id)) next.delete(item._id);
      else next.add(item._id);
      return next;
    });
  };

  const confirmMultiple = () => {
    const chosen = items.filter((i) => selectedIds.has(i._id));
    if (chosen.length > 0) {
      onSelect(chosen);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <h3 className="font-serif-editorial text-xl">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close media picker">
            <X className="h-5 w-5 text-[var(--text-muted)] hover:text-[var(--text-primary)]" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-3">
          <div className="flex items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs"
            >
              <option value="">All Categories</option>
              {Object.entries(MEDIA_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs"
            >
              {Object.entries(MEDIA_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-2 bg-[var(--bg-ink)] px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] text-white hover:opacity-90">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploading ? 'Uploading...' : 'Upload New'}
              <input
                type="file"
                className="hidden"
                accept={acceptPdf ? 'image/jpeg,image/png,image/webp,application/pdf' : 'image/jpeg,image/png,image/webp'}
                onChange={handleUpload}
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <p className="py-12 text-center text-sm text-[var(--text-muted)]">Loading media library…</p>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--text-muted)]">
              No matching media found. Upload a new file above.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => {
                const isSelected = selectedIds.has(item._id);
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`group relative flex flex-col border text-left transition-colors ${
                      isSelected
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'border-[var(--border-hairline)] hover:border-[var(--bg-ink)]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)]">
                      {item.resourceType === 'raw' ? (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
                          <FileText className="h-8 w-8" />
                          <span className="font-mono-meta text-[10px] uppercase">PDF</span>
                        </div>
                      ) : (
                        <img
                          src={item.imageUrl}
                          alt={item.altText || item.originalName}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                      {isSelected && (
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center bg-[var(--accent)] text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {item.originalName}
                      </p>
                      <p className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                        {formatBytes(item.bytes)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {multiple && (
          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-6 py-3">
            <span className="text-xs text-[var(--text-muted)]">{selectedIds.size} selected</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="border border-[var(--border-strong)] px-4 py-1.5 text-xs uppercase tracking-[0.14em]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmMultiple}
                disabled={selectedIds.size === 0}
                className="bg-[var(--bg-ink)] px-4 py-1.5 text-xs uppercase tracking-[0.14em] text-white disabled:opacity-40"
              >
                Use Selected
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


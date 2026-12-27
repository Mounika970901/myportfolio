import { useEffect, useState } from 'react';
import { X, ImagePlus, Trash2, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { MediaPickerModal } from '../components/MediaPickerModal.jsx';

const EMPTY = {
  title: '',
  summary: '',
  description: '',
  technologiesText: '',
  featuresText: '',
  role: '',
  contribution: '',
  year: '',
  category: '',
  githubLink: '',
  liveDemoLink: '',
  thumbnail: null,
  images: [],
  isPublished: false,
  isFeatured: false,
};

export function ProjectFormModal({ open, onClose, project, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [pickerMode, setPickerMode] = useState(null); // 'thumbnail' | 'gallery'

  useEffect(() => {
    if (!open) return;
    if (project) {
      setForm({
        title: project.title || '',
        summary: project.summary || '',
        description: project.description || '',
        technologiesText: (project.technologies || []).join(', '),
        featuresText: (project.features || []).join('\n'),
        role: project.role || '',
        contribution: project.contribution || '',
        year: project.year || '',
        category: project.category || '',
        githubLink: project.githubLink || '',
        liveDemoLink: project.liveDemoLink || '',
        thumbnail: project.thumbnail?.url ? project.thumbnail : null,
        images: Array.isArray(project.images) ? project.images.filter((i) => i?.url) : [],
        isPublished: Boolean(project.isPublished),
        isFeatured: Boolean(project.isFeatured),
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, project]);

  if (!open) return null;

  const moveImage = (index, dir) => {
    const next = [...form.images];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setForm((prev) => ({ ...prev, images: next }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        summary: form.summary.trim(),
        description: form.description.trim(),
        technologies: form.technologiesText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        features: form.featuresText
          .split('\n')
          .map((f) => f.trim())
          .filter(Boolean),
        role: form.role.trim(),
        contribution: form.contribution.trim(),
        year: form.year.trim(),
        category: form.category.trim(),
        githubLink: form.githubLink.trim(),
        liveDemoLink: form.liveDemoLink.trim(),
        thumbnail: form.thumbnail || { url: '', publicId: '', mediaId: null, alt: '' },
        images: form.images,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
      };

      if (project?._id) {
        await api.put(`/admin/projects/${project._id}`, payload);
        toast.success('Project updated.');
      } else {
        await api.post('/admin/projects', payload);
        toast.success('Project created.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
        onClick={onClose}
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-3xl flex-col border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
            <h2 className="font-serif-editorial text-2xl">
              {project ? 'Edit Project' : 'Add New Project'}
            </h2>
            <button type="button" onClick={onClose} aria-label="Close modal">
              <X className="h-5 w-5 text-[var(--text-muted)]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Category
                </label>
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Academic Project, Web App"
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Role
                </label>
                <input
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="e.g. Team Leader"
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Year
                </label>
                <input
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  placeholder="e.g. 2026"
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Short Summary
              </label>
              <input
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Full Description *
              </label>
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                My Contribution
              </label>
              <textarea
                rows={2}
                value={form.contribution}
                onChange={(e) => setForm({ ...form, contribution: e.target.value })}
                className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Technologies (comma-separated)
                </label>
                <input
                  value={form.technologiesText}
                  onChange={(e) => setForm({ ...form, technologiesText: e.target.value })}
                  placeholder="Optional"
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Features (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.featuresText}
                  onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  value={form.githubLink}
                  onChange={(e) => setForm({ ...form, githubLink: e.target.value })}
                  placeholder="https://github.com/..."
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Live Demo URL
                </label>
                <input
                  type="url"
                  value={form.liveDemoLink}
                  onChange={(e) => setForm({ ...form, liveDemoLink: e.target.value })}
                  placeholder="https://..."
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Thumbnail */}
            <div className="border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Project Thumbnail
                </span>
                <button
                  type="button"
                  onClick={() => setPickerMode('thumbnail')}
                  className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-3 py-1.5 text-xs hover:bg-[var(--bg-surface)]"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> {form.thumbnail ? 'Replace Thumbnail' : 'Choose Thumbnail'}
                </button>
              </div>
              {form.thumbnail?.url && (
                <div className="mt-3 flex items-center gap-4 border border-[var(--border-hairline)] p-2">
                  <img src={form.thumbnail.url} alt="" className="h-16 w-24 object-cover" />
                  <span className="flex-1 truncate text-xs text-[var(--text-secondary)]">
                    {form.thumbnail.originalName || form.thumbnail.url}
                  </span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, thumbnail: null })}
                    className="p-1 text-[var(--accent)]"
                    aria-label="Remove thumbnail"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Screenshots gallery */}
            <div className="border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Project Screenshots ({form.images.length})
                </span>
                <button
                  type="button"
                  onClick={() => setPickerMode('gallery')}
                  className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-3 py-1.5 text-xs hover:bg-[var(--bg-surface)]"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> Add Screenshots
                </button>
              </div>
              {form.images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {form.images.map((img, i) => (
                    <div key={`${img.url}-${i}`} className="border border-[var(--border-hairline)] p-2">
                      <img src={img.url} alt={img.alt || ''} className="aspect-[16/10] w-full object-cover" />
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => moveImage(i, -1)}
                            className="border border-[var(--border-hairline)] p-1 disabled:opacity-30"
                            aria-label="Move left"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={i === form.images.length - 1}
                            onClick={() => moveImage(i, 1)}
                            className="border border-[var(--border-hairline)] p-1 disabled:opacity-30"
                            aria-label="Move right"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="p-1 text-[var(--accent)]"
                          aria-label="Remove screenshot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-6 border-t border-[var(--border-hairline)] pt-5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  disabled={project?.githubIsPrivate}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                />
                <span>Published on public portfolio</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                <span>Featured</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="border border-[var(--border-strong)] px-4 py-2 text-xs uppercase tracking-[0.16em]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[var(--bg-ink)] px-6 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white hover:bg-[var(--accent)] disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {project ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>

      <MediaPickerModal
        open={Boolean(pickerMode)}
        onClose={() => setPickerMode(null)}
        defaultCategory={pickerMode === 'thumbnail' ? 'project_thumbnail' : 'project_screenshot'}
        multiple={pickerMode === 'gallery'}
        onSelect={(selection) => {
          if (pickerMode === 'thumbnail' && selection) {
            setForm((prev) => ({
              ...prev,
              thumbnail: {
                mediaId: selection._id,
                url: selection.imageUrl,
                publicId: selection.publicId,
                alt: selection.altText || form.title,
                originalName: selection.originalName,
              },
            }));
          } else if (pickerMode === 'gallery' && Array.isArray(selection)) {
            const added = selection.map((m) => ({
              mediaId: m._id,
              url: m.imageUrl,
              publicId: m.publicId,
              alt: m.altText || form.title,
              originalName: m.originalName,
            }));
            setForm((prev) => ({
              ...prev,
              images: [...prev.images, ...added],
            }));
          }
        }}
      />
    </>
  );
}


import { useState } from 'react';
import { Github, Loader2, X, Star, GitFork, AlertCircle, Check, Lock } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

export function GitHubImportModal({ open, onClose, onImported, onRequestSync }) {
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(null);
  const [duplicate, setDuplicate] = useState(null);
  const [editable, setEditable] = useState(null);
  const [selectedThumb, setSelectedThumb] = useState('');
  const [selectedImages, setSelectedImages] = useState([]);
  const [error, setError] = useState('');

  if (!open) return null;

  const reset = () => {
    setUrl('');
    setPreview(null);
    setDuplicate(null);
    setEditable(null);
    setSelectedThumb('');
    setSelectedImages([]);
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFetch = async (e) => {
    e.preventDefault();
    setFetching(true);
    setError('');
    setPreview(null);
    setDuplicate(null);
    try {
      const res = await api.post('/admin/github/import', { url: url.trim(), confirmSave: false });
      const data = res.data?.preview;
      setPreview(data);
      setDuplicate(res.data?.duplicate || { exists: false });
      setEditable({
        title: data.title || '',
        summary: data.summary || '',
        description: data.description || '',
        technologies: (data.technologies || []).join(', '),
        features: (data.features || []).join('\n'),
        role: '',
        liveDemoLink: data.liveDemoLink || '',
      });
      setSelectedThumb('');
      setSelectedImages([]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to fetch repository information.'));
    } finally {
      setFetching(false);
    }
  };

  const toggleGalleryImage = (imgUrl) => {
    setSelectedImages((prev) =>
      prev.includes(imgUrl) ? prev.filter((u) => u !== imgUrl) : [...prev, imgUrl]
    );
  };

  const handleSave = async (publishNow) => {
    if (!preview || !editable) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/admin/github/import', {
        url: preview.githubLink,
        confirmSave: true,
        isPublished: publishNow,
        title: editable.title,
        summary: editable.summary,
        description: editable.description,
        technologies: editable.technologies
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        features: editable.features
          .split('\n')
          .map((f) => f.trim())
          .filter(Boolean),
        role: editable.role,
        liveDemoLink: editable.liveDemoLink,
        selectedThumbnailUrl: selectedThumb,
        selectedImageUrls: selectedImages,
      });
      if (res.data?.imageWarnings?.length) {
        toast.info(`Imported with ${res.data.imageWarnings.length} skipped image(s).`);
      } else {
        toast.success(publishNow ? 'Project imported and published!' : 'Project saved as draft for review.');
      }
      reset();
      onImported();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save imported project.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-4"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Github className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-serif-editorial text-2xl">Import from GitHub</h2>
          </div>
          <button type="button" onClick={handleClose} aria-label="Close importer">
            <X className="h-5 w-5 text-[var(--text-muted)] hover:text-[var(--text-primary)]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Step 1: URL input */}
          <form onSubmit={handleFetch} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repository"
              className="flex-1 border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={fetching}
              className="inline-flex items-center justify-center gap-2 bg-[var(--bg-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-white hover:bg-[var(--accent)] disabled:opacity-50"
            >
              {fetching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Fetching...
                </>
              ) : (
                'Fetch Preview'
              )}
            </button>
          </form>

          {error && (
            <div className="flex items-start gap-2.5 border border-[var(--accent)] bg-[#fdf6f4] px-4 py-3 text-xs text-[var(--accent)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Duplicate detection banner */}
          {duplicate?.exists && (
            <div className="flex flex-wrap items-center justify-between gap-4 border border-amber-700 bg-amber-50 p-4 text-sm text-amber-900">
              <div>
                <p className="font-medium">Repository already imported</p>
                <p className="mt-0.5 text-xs">
                  Linked to existing project <strong>&ldquo;{duplicate.title}&rdquo;</strong>. No duplicate will be created.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const projectId = duplicate.projectId;
                  handleClose();
                  onRequestSync(projectId);
                }}
                className="bg-amber-900 px-4 py-2 text-xs uppercase tracking-[0.14em] text-white hover:opacity-90"
              >
                Update Existing Project
              </button>
            </div>
          )}

          {/* Step 2: Editable preview */}
          {preview && editable && !duplicate?.exists && (
            <div className="space-y-6 border-t border-[var(--border-hairline)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-surface)] px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-4 font-mono-meta text-[var(--text-secondary)]">
                  <span>{preview.githubOwner}/{preview.githubRepositoryName}</span>
                  <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5" /> {preview.githubStars}</span>
                  <span className="inline-flex items-center gap-1"><GitFork className="h-3.5 w-3.5" /> {preview.githubForks}</span>
                  {preview.githubLicense && <span>{preview.githubLicense}</span>}
                  {preview.primaryLanguage && <span>{preview.primaryLanguage}</span>}
                </div>
                {preview.githubIsPrivate && (
                  <span className="inline-flex items-center gap-1 border border-amber-700 bg-amber-50 px-2 py-0.5 font-mono-meta text-[10px] uppercase text-amber-900">
                    <Lock className="h-3 w-3" /> Private — Draft Only
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    Project Title
                  </label>
                  <input
                    value={editable.title}
                    onChange={(e) => setEditable({ ...editable, title: e.target.value })}
                    className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    Your Role
                  </label>
                  <input
                    value={editable.role}
                    onChange={(e) => setEditable({ ...editable, role: e.target.value })}
                    placeholder="e.g. Solo Developer, Team Leader"
                    className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Summary
                </label>
                <input
                  value={editable.summary}
                  onChange={(e) => setEditable({ ...editable, summary: e.target.value })}
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Description (extracted from README / repo metadata)
                </label>
                <textarea
                  rows={4}
                  value={editable.description}
                  onChange={(e) => setEditable({ ...editable, description: e.target.value })}
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    Technologies (comma-separated)
                  </label>
                  <input
                    value={editable.technologies}
                    onChange={(e) => setEditable({ ...editable, technologies: e.target.value })}
                    className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    Live Demo URL
                  </label>
                  <input
                    value={editable.liveDemoLink}
                    onChange={(e) => setEditable({ ...editable, liveDemoLink: e.target.value })}
                    placeholder="Optional"
                    className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Features (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editable.features}
                  onChange={(e) => setEditable({ ...editable, features: e.target.value })}
                  placeholder="No features section detected in README — add manually if desired."
                  className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>

              {/* Candidate images extracted from README / GitHub social preview */}
              {preview.candidateImages?.length > 0 && (
                <div>
                  <p className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    Detected GitHub Images (select to download safely to MongoDB)
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {preview.candidateImages.map((img) => {
                      const isThumb = selectedThumb === img.url;
                      const inGallery = selectedImages.includes(img.url);
                      return (
                        <div key={img.url} className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-2">
                          <img
                            src={img.url}
                            alt={img.alt}
                            className="aspect-[16/10] w-full object-cover bg-[var(--bg-surface)]"
                            loading="lazy"
                          />
                          <div className="mt-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em]">
                            <button
                              type="button"
                              onClick={() => setSelectedThumb(isThumb ? '' : img.url)}
                              className={`flex-1 border px-2 py-1 ${
                                isThumb
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                                  : 'border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                              }`}
                            >
                              {isThumb ? 'Cover ✓' : 'Set Cover'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleGalleryImage(img.url)}
                              className={`border px-2 py-1 ${
                                inGallery
                                  ? 'border-[var(--bg-ink)] bg-[var(--bg-ink)] text-white'
                                  : 'border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                              }`}
                            >
                              {inGallery ? <Check className="h-3 w-3" /> : 'Gallery'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {!preview.readmeContent && (
                <p className="text-xs italic text-[var(--text-muted)]">
                  No README.md was found in this repository. Only real repository metadata was extracted.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border-hairline)] px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="border border-[var(--border-strong)] px-4 py-2 text-xs uppercase tracking-[0.16em]"
          >
            Cancel Import
          </button>
          {preview && !duplicate?.exists && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="border border-[var(--bg-ink)] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save as Draft'}
              </button>
              {!preview.githubIsPrivate && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(true)}
                  className="bg-[var(--bg-ink)] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white hover:bg-[var(--accent)] disabled:opacity-50"
                >
                  {saving ? 'Publishing...' : 'Publish Project'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}


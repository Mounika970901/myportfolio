import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Github,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ProjectFormModal } from './ProjectFormModal.jsx';
import { GitHubImportModal } from './GitHubImportModal.jsx';
import { GitHubSyncModal } from './GitHubSyncModal.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

export function ProjectsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [syncProjectId, setSyncProjectId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyDelete, setBusyDelete] = useState(false);

  useDocumentMeta({ title: 'Manage Projects — Portfolio CMS' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/projects', { params: { limit: 100 } });
      setProjects(res.data?.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const togglePublish = async (proj) => {
    try {
      await api.put(`/admin/projects/${proj._id}`, {
        title: proj.title,
        description: proj.description,
        isPublished: !proj.isPublished,
      });
      toast.success(proj.isPublished ? 'Moved to draft.' : 'Published to portfolio.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update publish status.'));
    }
  };

  const move = async (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= projects.length) return;
    const reordered = [...projects];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setProjects(reordered);
    try {
      await api.put('/admin/projects/reorder', {
        items: reordered.map((p, i) => ({ id: p._id, displayOrder: i })),
      });
      toast.success('Order saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Reorder failed.'));
      load();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyDelete(true);
    try {
      await api.delete(`/admin/projects/${deleteTarget._id}`);
      toast.success('Project deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Delete failed.'));
    } finally {
      setBusyDelete(false);
    }
  };

  return (
    <div>
      <header className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
            Content Management
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl font-normal sm:text-4xl">Projects</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 border border-[var(--bg-ink)] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] hover:bg-[var(--bg-surface)] transition-colors"
          >
            <Github className="h-4 w-4" /> Import from GitHub
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-[var(--bg-ink)] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[var(--accent)] transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Project
          </button>
        </div>
      </header>

      {loading ? (
        <p className="py-12 text-sm text-[var(--text-muted)]">Loading projects…</p>
      ) : projects.length === 0 ? (
        <div className="mt-8 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 text-center">
          <p className="font-serif-editorial text-xl">No projects yet</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Add a project manually or import one directly from GitHub.
          </p>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          {projects.map((proj, idx) => (
            <div
              key={proj._id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="h-14 w-20 shrink-0 overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {proj.thumbnail?.url ? (
                    <img src={proj.thumbnail.url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono-meta text-[10px] text-[var(--text-muted)]">
                      NO IMG
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-serif-editorial text-xl text-[var(--text-primary)]">
                      {proj.title}
                    </h2>
                    <span
                      className={`px-2 py-0.5 font-mono-meta text-[9px] uppercase tracking-[0.14em] ${
                        proj.isPublished
                          ? 'bg-emerald-900/10 text-emerald-900'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      {proj.isPublished ? 'Published' : 'Draft'}
                    </span>
                    {proj.githubIsPrivate && (
                      <span className="inline-flex items-center gap-1 bg-amber-100 px-1.5 py-0.5 font-mono-meta text-[9px] uppercase text-amber-900">
                        <Lock className="h-2.5 w-2.5" /> Private Repo
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                    {proj.role || proj.category || 'Portfolio Work'}
                    {proj.githubOwner && ` · github.com/${proj.githubOwner}/${proj.githubRepositoryName}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  title="Move up"
                  className="border border-[var(--border-hairline)] p-2 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === projects.length - 1}
                  onClick={() => move(idx, 1)}
                  title="Move down"
                  className="border border-[var(--border-hairline)] p-2 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>

                {proj.githubRepositoryId && (
                  <button
                    type="button"
                    onClick={() => setSyncProjectId(proj._id)}
                    title="Sync from GitHub"
                    className="border border-[var(--border-hairline)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => togglePublish(proj)}
                  disabled={proj.githubIsPrivate && !proj.isPublished}
                  title={proj.isPublished ? 'Unpublish' : 'Publish'}
                  className="border border-[var(--border-hairline)] p-2 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                >
                  {proj.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>

                {proj.isPublished && !proj.githubIsPrivate && (
                  <a
                    href={`/projects/${proj.slug || proj._id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Preview live page"
                    className="border border-[var(--border-hairline)] p-2 hover:bg-[var(--bg-surface)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditing(proj);
                    setFormOpen(true);
                  }}
                  title="Edit"
                  className="border border-[var(--border-hairline)] p-2 hover:bg-[var(--bg-surface)]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(proj)}
                  title="Delete"
                  className="border border-[var(--border-hairline)] p-2 text-[var(--accent)] hover:bg-[#fdf6f4]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        project={editing}
        onSaved={load}
      />

      <GitHubImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={load}
        onRequestSync={(id) => setSyncProjectId(id)}
      />

      <GitHubSyncModal
        projectId={syncProjectId}
        onClose={() => setSyncProjectId(null)}
        onSynced={load}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        message={`"${deleteTarget?.title}" will be permanently removed. Any unreferenced MongoDB images will also be cleaned up.`}
        confirmLabel="Delete"
        destructive
        busy={busyDelete}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}


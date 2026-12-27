import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, ArrowUp, ArrowDown, X, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

const EMPTY = {
  title: '',
  organization: '',
  period: '',
  type: 'leadership',
  description: '',
  responsibilitiesText: '',
  relatedItemsText: '',
  isPublished: true,
};

export function ExperiencePage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useDocumentMeta({ title: 'Manage Experience — Portfolio CMS' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/experience');
      setItems(res.data?.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load experience records.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      organization: item.organization || '',
      period: item.period || '',
      type: item.type || 'leadership',
      description: item.description || '',
      responsibilitiesText: (item.responsibilities || []).join('\n'),
      relatedItemsText: (item.relatedItems || []).join(', '),
      isPublished: item.isPublished !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        organization: form.organization.trim(),
        period: form.period.trim(),
        type: form.type,
        description: form.description.trim(),
        responsibilities: form.responsibilitiesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        relatedItems: form.relatedItemsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isPublished: form.isPublished,
      };
      if (editing?._id) {
        await api.put(`/admin/experience/${editing._id}`, payload);
        toast.success('Experience updated.');
      } else {
        await api.post('/admin/experience', payload);
        toast.success('Experience added.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Save failed.'));
    } finally {
      setSaving(false);
    }
  };

  const move = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    setItems(next);
    try {
      await api.put('/admin/experience/reorder', {
        items: next.map((it, i) => ({ id: it._id, displayOrder: i })),
      });
    } catch {
      load();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/experience/${deleteTarget._id}`);
      toast.success('Record deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
            Content Management
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl font-normal sm:text-4xl">
            Experience &amp; Leadership
          </h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-[var(--bg-ink)] px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-white hover:bg-[var(--accent)]"
        >
          <Plus className="h-4 w-4" /> Add Entry
        </button>
      </header>

      {loading ? (
        <p className="py-12 text-sm text-[var(--text-muted)]">Loading…</p>
      ) : (
        <div className="mt-6 divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          {items.map((item, idx) => (
            <div key={item._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
                    {item.type}
                  </span>
                  {!item.isPublished && (
                    <span className="bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono-meta text-[9px] uppercase text-[var(--text-muted)]">
                      Hidden
                    </span>
                  )}
                </div>
                <h2 className="mt-1 font-serif-editorial text-xl">{item.title}</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {item.organization} {item.period && `· ${item.period}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} className="border border-[var(--border-hairline)] p-2 disabled:opacity-30">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={idx === items.length - 1} onClick={() => move(idx, 1)} className="border border-[var(--border-hairline)] p-2 disabled:opacity-30">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => openEdit(item)} className="border border-[var(--border-hairline)] p-2">
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => setDeleteTarget(item)} className="border border-[var(--border-hairline)] p-2 text-[var(--accent)]">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4" onClick={() => setModalOpen(false)}>
          <form onSubmit={handleSave} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-2xl flex-col border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
              <h2 className="font-serif-editorial text-2xl">{editing ? 'Edit Experience' : 'Add Experience'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Title *</label>
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm">
                    <option value="leadership">Leadership</option>
                    <option value="volunteer">Volunteer</option>
                    <option value="experience">Experience</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Organization *</label>
                  <input required value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Period / Label</label>
                  <input value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Responsibilities (one per line)</label>
                <textarea rows={4} value={form.responsibilitiesText} onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Related Projects (comma-separated)</label>
                <input value={form.relatedItemsText} onChange={(e) => setForm({ ...form, relatedItemsText: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
                <span>Published on public portfolio</span>
              </label>
            </div>
            <div className="flex justify-end gap-3 border-t border-[var(--border-hairline)] px-6 py-4">
              <button type="button" onClick={() => setModalOpen(false)} className="border border-[var(--border-strong)] px-4 py-2 text-xs uppercase tracking-[0.14em]">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 bg-[var(--bg-ink)] px-5 py-2 text-xs uppercase tracking-[0.14em] text-white">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete experience entry?"
        message={`Remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}


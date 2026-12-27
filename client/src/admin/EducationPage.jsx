import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, ArrowUp, ArrowDown, ImagePlus, X, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { MediaPickerModal } from '../components/MediaPickerModal.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

const EMPTY = {
  qualification: '',
  institution: '',
  affiliation: '',
  location: '',
  year: '',
  grade: '',
  description: '',
  logo: null,
  image: null,
  isPublished: true,
};

export function EducationPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [pickerMode, setPickerMode] = useState(null); // 'logo' | 'image'
  const [deleteTarget, setDeleteTarget] = useState(null);

  useDocumentMeta({ title: 'Manage Education — Portfolio CMS' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/education');
      setItems(res.data?.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load education records.'));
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
      qualification: item.qualification || '',
      institution: item.institution || '',
      affiliation: item.affiliation || '',
      location: item.location || '',
      year: item.year || '',
      grade: item.grade || '',
      description: item.description || '',
      logo: item.logo?.url ? item.logo : null,
      image: item.image?.url ? item.image : null,
      isPublished: item.isPublished !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        logo: form.logo || { url: '', publicId: '', mediaId: null, alt: '' },
        image: form.image || { url: '', publicId: '', mediaId: null, alt: '' },
      };
      if (editing?._id) {
        await api.put(`/admin/education/${editing._id}`, payload);
        toast.success('Education updated.');
      } else {
        await api.post('/admin/education', payload);
        toast.success('Education record added.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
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
      await api.put('/admin/education/reorder', {
        items: next.map((it, i) => ({ id: it._id, displayOrder: i })),
      });
    } catch {
      load();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/education/${deleteTarget._id}`);
      toast.success('Education record deleted.');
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
          <h1 className="mt-2 font-serif-editorial text-3xl font-normal sm:text-4xl">Education</h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-[var(--bg-ink)] px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-white hover:bg-[var(--accent)]"
        >
          <Plus className="h-4 w-4" /> Add Education
        </button>
      </header>

      {loading ? (
        <p className="py-12 text-sm text-[var(--text-muted)]">Loading…</p>
      ) : (
        <div className="mt-6 divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          {items.map((item, idx) => (
            <div key={item._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {item.logo?.url ? (
                    <img src={item.logo.url} alt="" className="h-full w-full object-contain p-1" />
                  ) : (
                    <span className="font-mono-meta text-[9px] text-[var(--text-muted)]">LOGO</span>
                  )}
                </div>
                <div>
                  <h2 className="font-serif-editorial text-xl">{item.qualification}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {item.institution} {item.grade && `· ${item.grade}`} {item.year && `· ${item.year}`}
                  </p>
                </div>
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
              <h2 className="font-serif-editorial text-2xl">{editing ? 'Edit Education' : 'Add Education'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Qualification *</label>
                <input required value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Institution *</label>
                <input required value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Affiliation</label>
                  <input value={form.affiliation} onChange={(e) => setForm({ ...form, affiliation: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Year</label>
                  <input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Grade / CGPA</label>
                  <input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>

              <div className="grid gap-4 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-meta text-[10px] uppercase text-[var(--text-muted)]">Institution Logo</span>
                    <button type="button" onClick={() => setPickerMode('logo')} className="inline-flex items-center gap-1 border border-[var(--border-strong)] px-2.5 py-1 text-xs">
                      <ImagePlus className="h-3.5 w-3.5" /> {form.logo ? 'Replace' : 'Upload'}
                    </button>
                  </div>
                  {form.logo?.url && (
                    <div className="mt-2 flex items-center gap-2 border border-[var(--border-hairline)] p-2">
                      <img src={form.logo.url} alt="" className="h-10 w-10 object-contain" />
                      <button type="button" onClick={() => setForm({ ...form, logo: null })} className="ml-auto text-[var(--accent)]"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-meta text-[10px] uppercase text-[var(--text-muted)]">Campus Image</span>
                    <button type="button" onClick={() => setPickerMode('image')} className="inline-flex items-center gap-1 border border-[var(--border-strong)] px-2.5 py-1 text-xs">
                      <ImagePlus className="h-3.5 w-3.5" /> {form.image ? 'Replace' : 'Upload'}
                    </button>
                  </div>
                  {form.image?.url && (
                    <div className="mt-2 flex items-center gap-2 border border-[var(--border-hairline)] p-2">
                      <img src={form.image.url} alt="" className="h-10 w-16 object-cover" />
                      <button type="button" onClick={() => setForm({ ...form, image: null })} className="ml-auto text-[var(--accent)]"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  )}
                </div>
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

      <MediaPickerModal
        open={Boolean(pickerMode)}
        onClose={() => setPickerMode(null)}
        defaultCategory={pickerMode === 'logo' ? 'institution_logo' : 'education'}
        onSelect={(media) => {
          setForm((prev) => ({
            ...prev,
            [pickerMode]: {
              mediaId: media._id,
              url: media.imageUrl,
              publicId: media.publicId,
              alt: media.altText || form.institution,
            },
          }));
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete education record?"
        message={`Remove "${deleteTarget?.qualification}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}


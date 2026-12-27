import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, ArrowUp, ArrowDown, Upload, FileText, X, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { MediaPickerModal } from '../components/MediaPickerModal.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

const EMPTY = {
  title: '',
  issuingOrganization: '',
  issueDate: '',
  credentialId: '',
  credentialUrl: '',
  description: '',
  certificateFile: null,
  isPublished: true,
};

export function CertificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useDocumentMeta({ title: 'Manage Certifications — Portfolio CMS' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/certifications');
      setItems(res.data?.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load certifications.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        certificateFile: form.certificateFile || {
          url: '',
          publicId: '',
          mediaId: null,
          resourceType: '',
          originalName: '',
          alt: '',
        },
      };
      if (editing?._id) {
        await api.put(`/admin/certifications/${editing._id}`, payload);
        toast.success('Certification updated.');
      } else {
        await api.post('/admin/certifications', payload);
        toast.success('Certification added.');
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
      await api.put('/admin/certifications/reorder', {
        items: next.map((it, i) => ({ id: it._id, displayOrder: i })),
      });
    } catch {
      load();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/certifications/${deleteTarget._id}`);
      toast.success('Certification deleted.');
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
            Certifications
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm(EMPTY);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 bg-[var(--bg-ink)] px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-white hover:bg-[var(--accent)]"
        >
          <Plus className="h-4 w-4" /> Add Certification
        </button>
      </header>

      {loading ? (
        <p className="py-12 text-sm text-[var(--text-muted)]">Loading…</p>
      ) : items.length === 0 ? (
        <div className="mt-8 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 text-center">
          <p className="font-serif-editorial text-xl">No certifications added yet</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            The Certifications section stays hidden on your public portfolio until you publish at least one certificate.
          </p>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          {items.map((item, idx) => (
            <div key={item._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-serif-editorial text-xl">{item.title}</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {item.issuingOrganization} {item.issueDate && `· ${item.issueDate}`}
                  {item.credentialId && ` · ID: ${item.credentialId}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} className="border border-[var(--border-hairline)] p-2 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" disabled={idx === items.length - 1} onClick={() => move(idx, 1)} className="border border-[var(--border-hairline)] p-2 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(item);
                    setForm({
                      title: item.title || '',
                      issuingOrganization: item.issuingOrganization || '',
                      issueDate: item.issueDate || '',
                      credentialId: item.credentialId || '',
                      credentialUrl: item.credentialUrl || '',
                      description: item.description || '',
                      certificateFile: item.certificateFile?.url ? item.certificateFile : null,
                      isPublished: Boolean(item.isPublished),
                    });
                    setModalOpen(true);
                  }}
                  className="border border-[var(--border-hairline)] p-2"
                >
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
              <h2 className="font-serif-editorial text-2xl">{editing ? 'Edit Certification' : 'Add Certification'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Issuing Organization *</label>
                  <input required value={form.issuingOrganization} onChange={(e) => setForm({ ...form, issuingOrganization: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Issue Date</label>
                  <input value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} placeholder="e.g. Jan 2026" className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Credential ID</label>
                  <input value={form.credentialId} onChange={(e) => setForm({ ...form, credentialId: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Verification URL</label>
                  <input type="url" value={form.credentialUrl} onChange={(e) => setForm({ ...form, credentialUrl: e.target.value })} className="mt-1.5 w-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-meta text-[10px] uppercase text-[var(--text-muted)]">Certificate Image or PDF</span>
                  <button type="button" onClick={() => setPickerOpen(true)} className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-3 py-1.5 text-xs">
                    <Upload className="h-3.5 w-3.5" /> {form.certificateFile ? 'Replace File' : 'Upload / Select'}
                  </button>
                </div>
                {form.certificateFile?.url && (
                  <div className="mt-3 flex items-center gap-3 border border-[var(--border-hairline)] p-2">
                    {form.certificateFile.resourceType === 'raw' ? (
                      <FileText className="h-8 w-8 text-[var(--text-muted)]" />
                    ) : (
                      <img src={form.certificateFile.url} alt="" className="h-12 w-16 object-cover" />
                    )}
                    <span className="flex-1 truncate text-xs">{form.certificateFile.originalName || form.certificateFile.url}</span>
                    <button type="button" onClick={() => setForm({ ...form, certificateFile: null })} className="text-[var(--accent)]"><Trash2 className="h-4 w-4" /></button>
                  </div>
                )}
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
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        defaultCategory="certification"
        acceptPdf
        onSelect={(media) => {
          setForm((prev) => ({
            ...prev,
            certificateFile: {
              mediaId: media._id,
              url: media.imageUrl,
              publicId: media.publicId,
              resourceType: media.resourceType || 'image',
              originalName: media.originalName,
              alt: media.altText || form.title,
            },
          }));
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete certification?"
        message={`Remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}


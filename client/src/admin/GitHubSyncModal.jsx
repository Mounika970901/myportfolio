import { useEffect, useState } from 'react';
import { RefreshCw, X, Loader2, AlertTriangle } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

export function GitHubSyncModal({ projectId, onClose, onSynced }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [diff, setDiff] = useState([]);
  const [meta, setMeta] = useState(null);
  const [selectedFields, setSelectedFields] = useState(new Set());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setError('');
    api
      .post(`/admin/github/sync/${projectId}`, {})
      .then((res) => {
        const rows = res.data?.diff || [];
        setDiff(rows);
        setMeta(res.data?.metadata || null);
        // Pre-select ONLY changed fields that were NOT manually edited
        const defaults = new Set(
          rows.filter((r) => r.changed && !r.manuallyEdited).map((r) => r.field)
        );
        setSelectedFields(defaults);
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to fetch GitHub diff.')))
      .finally(() => setLoading(false));
  }, [projectId]);

  if (!projectId) return null;

  const toggleField = (field) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      await api.post(`/admin/github/sync/${projectId}`, {
        applyFields: [...selectedFields],
      });
      toast.success('Project synchronized with GitHub.');
      onSynced();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to apply sync changes.'));
    } finally {
      setApplying(false);
    }
  };

  const renderVal = (val) => {
    if (Array.isArray(val)) return val.length ? val.join(', ') : '(empty)';
    return val ? String(val).slice(0, 260) : '(empty)';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[86] flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-serif-editorial text-2xl">Sync with GitHub</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close sync modal">
            <X className="h-5 w-5 text-[var(--text-muted)]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Comparing repository with saved project…
            </div>
          ) : error ? (
            <p className="border border-[var(--accent)] bg-[#fdf6f4] p-4 text-xs text-[var(--accent)]">
              {error}
            </p>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Choose which fields to overwrite from GitHub. Manually edited fields are unchecked by default to protect your edits. Selected images are never overwritten automatically.
              </p>

              {meta && (
                <div className="flex flex-wrap gap-4 bg-[var(--bg-surface)] px-4 py-2.5 font-mono-meta text-[11px] text-[var(--text-secondary)]">
                  <span>Stars: {meta.stars}</span>
                  <span>Forks: {meta.forks}</span>
                  {meta.primaryLanguage && <span>Language: {meta.primaryLanguage}</span>}
                  {meta.license && <span>License: {meta.license}</span>}
                </div>
              )}

              <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)]">
                {diff.map((row) => (
                  <label
                    key={row.field}
                    className={`flex cursor-pointer items-start gap-3 p-4 ${
                      row.changed ? 'bg-[var(--bg-paper)]' : 'opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedFields.has(row.field)}
                      onChange={() => toggleField(row.field)}
                      className="mt-1"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-meta text-xs font-medium uppercase tracking-[0.14em]">
                          {row.field}
                        </span>
                        {!row.changed && (
                          <span className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                            No change
                          </span>
                        )}
                        {row.manuallyEdited && (
                          <span className="inline-flex items-center gap-1 bg-amber-100 px-1.5 py-0.5 font-mono-meta text-[9px] uppercase text-amber-900">
                            <AlertTriangle className="h-2.5 w-2.5" /> Manually Edited
                          </span>
                        )}
                      </div>
                      <div className="grid gap-2 text-xs sm:grid-cols-2">
                        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                          <p className="font-mono-meta text-[9px] uppercase text-[var(--text-muted)]">
                            Current
                          </p>
                          <p className="mt-1 break-words text-[var(--text-secondary)]">
                            {renderVal(row.current)}
                          </p>
                        </div>
                        <div className="border border-[var(--border-hairline)] bg-white p-2">
                          <p className="font-mono-meta text-[9px] uppercase text-[var(--accent)]">
                            GitHub Incoming
                          </p>
                          <p className="mt-1 break-words text-[var(--text-primary)]">
                            {renderVal(row.incoming)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </>
          )}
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
            type="button"
            disabled={applying || loading}
            onClick={handleApply}
            className="bg-[var(--bg-ink)] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white hover:bg-[var(--accent)] disabled:opacity-50"
          >
            {applying ? 'Syncing...' : `Apply (${selectedFields.size} fields)`}
          </button>
        </div>
      </div>
    </div>
  );
}


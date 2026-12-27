import { useCallback, useEffect, useState } from 'react';
import { Trash2, MailOpen, Mail } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { formatDate } from '../utils/formatters.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

export function MessagesPage() {
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useDocumentMeta({ title: 'Contact Messages — Portfolio CMS' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/messages', { params: { limit: 100 } });
      setMessages(res.data?.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load messages.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRead = async (msg) => {
    try {
      const res = await api.patch(`/admin/messages/${msg._id}`, { isRead: !msg.isRead });
      const updated = res.data?.item;
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? updated : m)));
      if (selected?._id === msg._id) setSelected(updated);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const openMsg = async (msg) => {
    setSelected(msg);
    if (!msg.isRead) {
      try {
        const res = await api.patch(`/admin/messages/${msg._id}`, { isRead: true });
        setMessages((prev) => prev.map((m) => (m._id === msg._id ? res.data.item : m)));
        setSelected(res.data.item);
      } catch {
        // ignore read update failure
      }
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/messages/${deleteTarget._id}`);
      toast.success('Message deleted.');
      if (selected?._id === deleteTarget._id) setSelected(null);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <header className="border-b border-[var(--border-hairline)] pb-6">
        <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
          Inbox
        </p>
        <h1 className="mt-2 font-serif-editorial text-3xl font-normal sm:text-4xl">
          Contact Messages
        </h1>
      </header>

      {loading ? (
        <p className="py-12 text-sm text-[var(--text-muted)]">Loading messages…</p>
      ) : messages.length === 0 ? (
        <div className="mt-8 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 text-center text-sm text-[var(--text-muted)]">
          No contact form submissions yet.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] lg:col-span-5">
            {messages.map((msg) => (
              <button
                key={msg._id}
                type="button"
                onClick={() => openMsg(msg)}
                className={`block w-full p-4 text-left transition-colors ${
                  selected?._id === msg._id
                    ? 'bg-[var(--bg-surface)] border-l-2 border-[var(--accent)]'
                    : 'hover:bg-[var(--bg-paper)] border-l-2 border-transparent'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`truncate text-sm ${!msg.isRead ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                    {!msg.isRead && (
                      <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                    )}
                    {msg.subject}
                  </p>
                  <span className="shrink-0 font-mono-meta text-[10px] text-[var(--text-muted)]">
                    {formatDate(msg.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{msg.name}</p>
              </button>
            ))}
          </div>

          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 lg:col-span-7">
            {!selected ? (
              <p className="py-12 text-center text-sm text-[var(--text-muted)]">
                Select a message to read.
              </p>
            ) : (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                  <div>
                    <h2 className="font-serif-editorial text-2xl">{selected.subject}</h2>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {selected.name} ·{' '}
                      <a href={`mailto:${selected.email}`} className="text-[var(--accent)] underline">
                        {selected.email}
                      </a>
                    </p>
                    <p className="mt-1 font-mono-meta text-[10px] text-[var(--text-muted)]">
                      Received {formatDate(selected.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRead(selected)}
                      title={selected.isRead ? 'Mark unread' : 'Mark read'}
                      className="border border-[var(--border-hairline)] p-2 hover:bg-[var(--bg-surface)]"
                    >
                      {selected.isRead ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selected)}
                      title="Delete message"
                      className="border border-[var(--border-hairline)] p-2 text-[var(--accent)] hover:bg-[#fdf6f4]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-6 whitespace-pre-wrap text-sm leading-[1.85] text-[var(--text-primary)]">
                  {selected.message}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete message?"
        message={`Delete message from "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}


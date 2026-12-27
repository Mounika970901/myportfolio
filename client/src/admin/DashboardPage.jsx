import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, AlertCircle, Palette } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/formatters.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

export function DashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useDocumentMeta({ title: 'Dashboard — Studio CMS' });

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err, 'Failed to load dashboard overview.')))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return <p className="py-12 font-mono-meta text-xs text-[var(--text-secondary)]">Loading dashboard metrics…</p>;
  }

  const s = data?.stats || {};
  const integrations = data?.integrations || {};

  const metrics = [
    { label: 'Total Projects', value: s.totalProjects ?? 0, sub: `${s.publishedProjects ?? 0} published · ${s.draftProjects ?? 0} draft`, to: '/admin/projects' },
    { label: 'Education Records', value: s.totalEducation ?? 0, sub: 'Academic entries', to: '/admin/education' },
    { label: 'Certifications', value: s.totalCertifications ?? 0, sub: 'Verified credentials', to: '/admin/certifications' },
    { label: 'Messages', value: s.totalMessages ?? 0, sub: `${s.unreadMessages ?? 0} unread`, to: '/admin/messages' },
  ];

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
            CMS Overview
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Portfolio Dashboard
          </h1>
        </div>
        <Link
          to="/admin/settings"
          className="inline-flex items-center gap-2 bg-[var(--accent)] px-4 py-2.5 font-mono-meta text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-ink)] hover:opacity-90"
        >
          <Palette className="h-3.5 w-3.5" /> Customize Theme &amp; Text
        </Link>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-px border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <Link
            key={m.label}
            to={m.to}
            className="group flex flex-col justify-between bg-[var(--bg-surface)] p-6 transition-colors hover:bg-[var(--bg-paper)]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                {m.label}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-secondary)] group-hover:text-[var(--accent)]" />
            </div>
            <p className="mt-4 font-heading text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
              {m.value}
            </p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{m.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
          Service Integrations
        </h2>
        <div className="mt-4 flex flex-wrap gap-6 text-xs">
          {[
            { name: 'MongoDB GridFS Storage', active: true, hint: 'Images & PDFs stored directly in MongoDB' },
            { name: 'Redis Rate-Limit Store', active: integrations.redis, hint: 'Memory fallback locally' },
            { name: 'GitHub Token', active: integrations.githubToken, hint: 'Public imports work without token' },
          ].map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              {item.active ? (
                <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-500" />
              )}
              <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
              <span className="text-[var(--text-secondary)]">
                — {item.active ? 'Connected' : item.hint}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="font-heading text-xl font-semibold">Recent Messages</h2>
            <Link to="/admin/messages" className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
              View All
            </Link>
          </div>
          {!data?.recentMessages?.length ? (
            <p className="py-8 text-sm text-[var(--text-secondary)]">No contact messages yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {data.recentMessages.map((msg) => (
                <li key={msg._id} className="py-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {!msg.isRead && (
                        <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                      )}
                      {msg.subject}
                    </p>
                    <span className="shrink-0 font-mono-meta text-[10px] text-[var(--text-secondary)]">
                      {formatDate(msg.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {msg.name} · {msg.email}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="font-heading text-xl font-semibold">Recent Activity</h2>
            <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
              Audit Log
            </span>
          </div>
          {!data?.recentActivity?.length ? (
            <p className="py-8 text-sm text-[var(--text-secondary)]">No recent admin activity.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {data.recentActivity.map((act) => (
                <li key={act._id} className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-xs leading-relaxed text-[var(--text-primary)]">
                    {act.summary}
                  </span>
                  <span className="shrink-0 font-mono-meta text-[10px] text-[var(--text-secondary)]">
                    {formatDate(act.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

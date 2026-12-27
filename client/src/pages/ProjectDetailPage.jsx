import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, ArrowUpRight, Github, Star, GitFork, Scale, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../services/api.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { LoadingScreen } from '../components/LoadingScreen.jsx';
import { Lightbox } from '../components/Lightbox.jsx';
import { formatDate, humanizeDisplayText, safeExternalUrl, splitFeatureLabel } from '../utils/formatters.js';

export function ProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [readmeOpen, setReadmeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/projects/${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) {
          setProject(res.data?.item || null);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError('Project not found or not currently published.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useDocumentMeta({
    title: project ? `${project.title} — Peethani Mounika` : 'Project — Peethani Mounika',
    description: project?.summary || project?.description?.slice(0, 155),
  });

  if (loading) return <LoadingScreen label="Loading Case Study" />;

  if (error || !project) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-28 text-center">
        <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[var(--accent)]">404</p>
        <h1 className="mt-4 font-serif-editorial text-4xl">Project unavailable</h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">{error}</p>
        <Link
          to="/#projects"
          className="mt-8 inline-flex items-center gap-2 border border-[var(--bg-ink)] px-6 py-3 text-xs uppercase tracking-[0.18em] hover:bg-[var(--bg-ink)] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Portfolio
        </Link>
      </div>
    );
  }

  const gallery = [];
  if (safeExternalUrl(project.thumbnail?.url)) {
    gallery.push({
      url: safeExternalUrl(project.thumbnail.url),
      alt: project.thumbnail.alt || project.title,
      title: `${project.title} — Cover`,
    });
  }
  for (const img of project.images || []) {
    const u = safeExternalUrl(img.url);
    if (u && !gallery.some((g) => g.url === u)) {
      gallery.push({ url: u, alt: img.alt || project.title, title: img.alt || project.title });
    }
  }

  const githubUrl = safeExternalUrl(project.githubLink);
  const demoUrl = safeExternalUrl(project.liveDemoLink);

  return (
    <article className="mx-auto max-w-[1200px] px-5 pb-24 pt-10 sm:px-8 lg:px-12 lg:pt-14">
      <Link
        to="/#projects"
        className="editorial-link inline-flex items-center gap-2 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All Projects
      </Link>

      <header className="mt-10 border-b border-[var(--border-hairline)] pb-10">
        <div className="flex flex-wrap items-center gap-3 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          <span>{project.category || 'Case Study'}</span>
          {project.role && (
            <>
              <span className="h-px w-5 bg-[var(--border-strong)]" />
              <span className="text-[var(--text-muted)]">{project.role}</span>
            </>
          )}
          {project.year && (
            <>
              <span className="h-px w-5 bg-[var(--border-strong)]" />
              <span className="text-[var(--text-muted)]">{project.year}</span>
            </>
          )}
        </div>

        <h1 className="mt-4 font-serif-editorial text-4xl font-normal leading-[1.08] sm:text-5xl lg:text-6xl">
          {project.title}
        </h1>

        {project.summary && (
          <p className="mt-5 max-w-3xl font-serif-editorial text-xl leading-relaxed text-[var(--text-secondary)]">
            {humanizeDisplayText(project.summary)}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[var(--accent)] px-5 py-3 font-mono-meta text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent-ink)] hover:opacity-90 transition-opacity"
            >
              <Github className="h-4 w-4" /> GitHub Repository
            </a>
          )}
          {demoUrl && (
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--bg-ink)] px-5 py-3 text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
            >
              Live Demo <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </div>

        {project.githubRepositoryId && (
          <div className="mt-7 flex flex-wrap items-center gap-6 font-mono-meta text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 text-[var(--accent)]" /> {project.githubStars || 0} stars
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GitFork className="h-3.5 w-3.5" /> {project.githubForks || 0} forks
            </span>
            {project.githubLicense && (
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5" /> {project.githubLicense}
              </span>
            )}
            {project.githubUpdatedAt && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Updated {formatDate(project.githubUpdatedAt)}
              </span>
            )}
          </div>
        )}
      </header>

      {/* Gallery */}
      {gallery.length > 0 && (
        <section className="mt-12" aria-label="Project Gallery">
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="block w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <img
              src={gallery[0].url}
              alt={gallery[0].alt}
              className="max-h-[540px] w-full object-cover transition-transform duration-500 hover:scale-[1.015]"
            />
          </button>

          {gallery.length > 1 && (
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {gallery.slice(1).map((img, i) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setLightboxIndex(i + 1)}
                  className="aspect-[16/10] overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <img
                    src={img.url}
                    alt={img.alt}
                    loading="lazy"
                    className="h-full w-full object-cover hover:scale-[1.04] transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Details grid */}
      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-10">
          <section>
            <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
              Overview
            </h2>
            <div className="mt-4 space-y-4 text-base leading-[1.85] text-[var(--text-secondary)]">
              {humanizeDisplayText(project.description)
                .split(/\n{2,}/)
                .filter(Boolean)
                .map((p, idx) => (
                  <p key={idx} className={idx === 0 ? 'font-serif-editorial text-[19px] leading-[1.7] text-[var(--text-primary)]' : ''}>
                    {p}
                  </p>
                ))}
            </div>
          </section>

          {project.readmeSections?.problemStatement && (
            <section className="border-t border-[var(--border-hairline)] pt-8">
              <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
                Problem Statement
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-[1.85] text-[var(--text-secondary)]">
                {humanizeDisplayText(project.readmeSections.problemStatement)}
              </p>
            </section>
          )}

          {project.readmeSections?.objectives && (
            <section className="border-t border-[var(--border-hairline)] pt-8">
              <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
                Objectives
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-[1.85] text-[var(--text-secondary)]">
                {humanizeDisplayText(project.readmeSections.objectives)}
              </p>
            </section>
          )}

          {project.readmeSections?.architecture && (
            <section className="border-t border-[var(--border-hairline)] pt-8">
              <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
                Architecture
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-[1.85] text-[var(--text-secondary)]">
                {humanizeDisplayText(project.readmeSections.architecture)}
              </p>
            </section>
          )}

          {project.contribution && (
            <section className="border-t border-[var(--border-hairline)] pt-8">
              <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
                My Contribution
              </h2>
              <p className="mt-4 text-base leading-[1.85] text-[var(--text-secondary)]">
                {project.contribution}
              </p>
            </section>
          )}

          {(project.readmeSections?.installation || project.readmeSections?.usage) && (
            <section className="border-t border-[var(--border-hairline)] pt-8 space-y-6">
              {project.readmeSections?.installation && (
                <div>
                  <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
                    Installation &amp; Setup
                  </h2>
                  <div className="readme-prose mt-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {humanizeDisplayText(project.readmeSections.installation)}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
              {project.readmeSections?.usage && (
                <div>
                  <h2 className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
                    Usage
                  </h2>
                  <div className="readme-prose mt-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {humanizeDisplayText(project.readmeSections.usage)}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </section>
          )}

          {project.readmeContent && (
            <section className="border-t border-[var(--border-hairline)] pt-8">
              <button
                type="button"
                onClick={() => setReadmeOpen((v) => !v)}
                className="flex w-full items-center justify-between border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 text-left transition-colors hover:border-[var(--bg-ink)]"
              >
                <span className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--text-primary)]">
                  Full Repository Documentation (README.md)
                </span>
                {readmeOpen ? (
                  <ChevronUp className="h-4 w-4 text-[var(--accent)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
                )}
              </button>
              {readmeOpen && (
                <div className="readme-prose border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {humanizeDisplayText(project.readmeContent)}
                  </ReactMarkdown>
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-8">
          {project.features?.length > 0 && (
            <div className="border-t border-[var(--border-strong)] pt-5">
              <h3 className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                Key Features &amp; Scope
              </h3>
              <ul className="mt-4 space-y-3.5 text-sm leading-relaxed">
                {project.features.map((rawFeat, i) => {
                  const { label, detail } = splitFeatureLabel(rawFeat);
                  return (
                    <li key={`${label}-${i}`} className="flex items-baseline gap-2.5 border-b border-[var(--border-hairline)] pb-3 last:border-b-0 last:pb-0">
                      <span className="h-1 w-1 shrink-0 translate-y-[-3px] rounded-full bg-[var(--accent)]" />
                      <span className="text-[var(--text-secondary)]">
                        {label ? (
                          <>
                            <strong className="font-semibold text-[var(--text-primary)]">{label}</strong>
                            {detail && <span className="block mt-0.5 text-[13px]">{detail}</span>}
                          </>
                        ) : (
                          detail
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {project.technologies?.length > 0 && (
            <div className="border-t border-[var(--border-strong)] pt-5">
              <h3 className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                Technologies
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono-meta text-[11px] text-[var(--text-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {project.githubTopics?.length > 0 && (
            <div className="border-t border-[var(--border-strong)] pt-5">
              <h3 className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                Topics
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.githubTopics.map((topic) => (
                  <span key={topic} className="font-mono-meta text-xs text-[var(--text-secondary)]">
                    #{topic}
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <Lightbox
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        items={gallery}
        activeIndex={lightboxIndex ?? 0}
        onChangeIndex={setLightboxIndex}
      />
    </article>
  );
}


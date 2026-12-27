import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUpRight, Github } from 'lucide-react';
import { getShortSummary, padIndex, safeExternalUrl, splitFeatureLabel } from '../utils/formatters.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - (1 - t) ** 3;
const ENTER = 0.72; // Share of each card's scroll screen spent arriving; remainder rests in place

function arrived(j, v, count) {
  if (j <= 0) return 1;
  const span = Math.max(1, count - 1);
  return easeOut(clamp01((v * span - (j - 1)) / ENTER));
}

function formatHost(url) {
  try {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  } catch {
    return url;
  }
}

/**
 * Concave cut-out corner action pill modeled on Aakash Mehra's Project Deck (21st.dev),
 * seamlessly filled with the page ground color and wired to internal case-study routes.
 */
function VisitNotch({ project, ground, accentColor }) {
  const R = 18;
  const detailPath = `/projects/${project.slug || project._id}`;
  const liveDemo = safeExternalUrl(project.liveDemoLink);
  const subtitle = liveDemo
    ? formatHost(liveDemo)
    : project.role || project.category || 'View case study';

  const corner = (
    <svg aria-hidden="true" width={R} height={R} viewBox={`0 0 ${R} ${R}`} className="block">
      <path d={`M${R} 0 V${R} H0 A${R} ${R} 0 0 0 ${R} 0 Z`} fill={ground} />
    </svg>
  );

  return (
    <div className="absolute right-0 bottom-0 z-20">
      <div className="pointer-events-none absolute right-0 bottom-full">{corner}</div>
      <div className="pointer-events-none absolute right-full bottom-0">{corner}</div>

      <Link
        to={detailPath}
        aria-label={`Open case study for ${project.title}`}
        className="group flex items-center gap-3.5 rounded-tl-[20px] py-2.5 pr-1.5 pl-4 text-[var(--text-primary)] outline-none sm:gap-5 sm:py-3.5 sm:pr-2 sm:pl-6"
        style={{ background: ground }}
      >
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="max-w-[160px] truncate text-[15px] font-semibold tracking-[-0.015em] sm:max-w-[260px] sm:text-[18px]">
            {project.title}
          </span>
          <span className="max-w-[160px] truncate text-[12px] text-[var(--text-secondary)] underline-offset-4 group-hover:underline group-focus-visible:underline sm:max-w-[260px] sm:text-[13px]">
            {subtitle}
          </span>
        </span>
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--accent-ink)] transition-transform duration-200 ease-out group-hover:rotate-45 group-active:scale-90 sm:size-12"
          style={{ background: accentColor }}
        >
          <ArrowUpRight className="size-4 sm:size-5" strokeWidth={2.2} />
        </span>
      </Link>
    </div>
  );
}

/**
 * Editorial fallback face shown on the 16:9 card when a project does not yet have a screenshot uploaded.
 */
function EditorialCardFace({ project, index }) {
  const excerpt = getShortSummary(project, 260);
  const githubUrl = safeExternalUrl(project.githubLink);
  const demoUrl = safeExternalUrl(project.liveDemoLink);
  const cleanFeatures = (project.features || [])
    .map((f) => splitFeatureLabel(f))
    .filter((f) => f.label || f.detail)
    .slice(0, 4);

  return (
    <div
      className="swiss-grid-bg flex h-full w-full flex-col justify-between bg-[var(--bg-surface)] p-6 pb-20 sm:p-10 sm:pb-24 lg:p-12 lg:pb-24"
    >
      {/* Top index row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center gap-3 font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
          <span className="text-[var(--accent)]">No. {padIndex(index)}</span>
          <span className="h-px w-5 bg-[var(--border-strong)]" />
          <span>{project.category || 'Project Dossier'}</span>
          {project.year && (
            <>
              <span className="h-px w-5 bg-[var(--border-strong)]" />
              <span>{project.year}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4">
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Github className="h-3.5 w-3.5" /> Source
            </a>
          )}
          {demoUrl && (
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--accent)] hover:underline underline-offset-4"
            >
              Live <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Main editorial content */}
      <div className="my-auto grid gap-6 py-4 lg:grid-cols-12 lg:gap-10 lg:items-center">
        <div className="lg:col-span-7">
          {project.role && (
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
              Role — {project.role}
            </p>
          )}
          <h3 className="mt-2.5 font-serif-editorial text-[clamp(2rem,4.6vw,3.8rem)] font-normal italic leading-[1.04] tracking-[-0.015em] text-[var(--text-primary)]">
            {project.title}
          </h3>
          {excerpt && (
            <p className="mt-4 max-w-xl text-sm leading-[1.75] text-[var(--text-secondary)] sm:text-[15px]">
              {excerpt}
            </p>
          )}
          {project.technologies?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {project.technologies.slice(0, 6).map((tech) => (
                <span
                  key={tech}
                  className="border border-[var(--border-strong)] bg-[var(--bg-paper)] px-2.5 py-1 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>

        {cleanFeatures.length > 0 && (
          <div className="hidden border-l border-[var(--border-hairline)] pl-8 lg:col-span-5 lg:block">
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              Key Highlights
            </p>
            <ul className="mt-4 space-y-3 text-[13px] leading-snug">
              {cleanFeatures.map((feat, fIdx) => (
                <li key={`${feat.label}-${fIdx}`} className="flex items-baseline gap-2.5">
                  <span className="h-1 w-1 shrink-0 translate-y-[-3px] rounded-full bg-[var(--accent)]" />
                  <span className="text-[var(--text-secondary)]">
                    {feat.label ? (
                      <>
                        <strong className="font-semibold text-[var(--text-primary)]">
                          {feat.label}
                        </strong>
                        {feat.detail && (
                          <span>
                            {' — '}
                            {feat.detail.length > 74
                              ? `${feat.detail.slice(0, 71).replace(/\s+\S*$/, '')}…`
                              : feat.detail}
                          </span>
                        )}
                      </>
                    ) : (
                      feat.detail
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bottom meta strip */}
      <div className="flex items-center gap-4 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
        <span>
          {project.features?.length
            ? `${project.features.length} Feature${project.features.length > 1 ? 's' : ''}`
            : 'Case Study'}
        </span>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">
          {String(index + 1).padStart(2, '0')} / {project.githubRepositoryId ? 'GitHub Imported' : 'Portfolio Entry'}
        </span>
      </div>
    </div>
  );
}

function DeckCard({ project, index, count, progress, still, ground, accentColor }) {
  const thumbUrl = safeExternalUrl(project.thumbnail?.url);
  const githubUrl = safeExternalUrl(project.githubLink);
  const demoUrl = safeExternalUrl(project.liveDemoLink);

  // Count how many cards are now lying on top of this one, smoothly
  const above = (v) => {
    let n = 0;
    for (let j = index + 1; j < count; j += 1) {
      n += arrived(j, v, count);
    }
    return Math.min(3, n);
  };

  const y = useTransform(progress, (v) => `${(1 - arrived(index, v, count)) * 108 - above(v) * 4.5}svh`);
  const rotateX = useTransform(progress, (v) => -(1 - arrived(index, v, count)) * 28 + above(v) * 4.5);
  const scale = useTransform(progress, (v) => 0.9 + 0.1 * arrived(index, v, count) - above(v) * 0.048);
  const filter = useTransform(
    progress,
    (v) => `blur(${((1 - arrived(index, v, count)) ** 2 * 11 + above(v) * 1.05).toFixed(2)}px)`
  );
  const dim = useTransform(progress, (v) => above(v) * 0.14);
  const stillY = useTransform(progress, (v) => (arrived(index, v, count) >= 0.5 ? '0svh' : '110svh'));

  return (
    <motion.article
      aria-label={`${project.title}: ${getShortSummary(project, 160)}`}
      className="col-start-1 row-start-1 mt-[3svh] w-[min(100%,calc(78svh*16/9),1320px)] origin-[50%_25%] will-change-[transform,filter] max-sm:w-full"
      style={{ zIndex: index + 1, ...(still ? { y: stillY } : { y, rotateX, scale, filter }) }}
    >
      <div
        className="relative overflow-hidden rounded-[24px] shadow-[0_50px_90px_-35px_rgba(23,22,20,0.45)]"
        style={{ background: ground }}
      >
        <div className="relative aspect-[16/9] w-full max-sm:aspect-[4/5]">
          {thumbUrl ? (
            <>
              <img
                src={thumbUrl}
                alt={project.thumbnail?.alt || project.title}
                loading={index < 2 ? 'eager' : 'lazy'}
                decoding="async"
                className="block h-full w-full object-cover object-top"
              />
              {/* Subtle top pill links when screenshot fills card */}
              {(githubUrl || demoUrl) && (
                <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-ink)]/80 px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur-[2px] hover:bg-[var(--bg-ink)] transition-colors"
                    >
                      <Github className="h-3 w-3" /> Source
                    </a>
                  )}
                  {demoUrl && (
                    <a
                      href={demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-paper)]/90 px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)] hover:bg-white transition-colors"
                    >
                      Demo <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </>
          ) : (
            <EditorialCardFace project={project} index={index} />
          )}
        </div>

        <VisitNotch project={project} ground={ground} accentColor={accentColor} />

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black"
          style={{ opacity: still ? 0 : dim }}
        />
      </div>
    </motion.article>
  );
}

export function ScrollStackingDeck({ projects = [], ground = '#F6F3EE', accentColor = '#9A3B26' }) {
  const deckRef = useRef(null);
  const reduce = useReducedMotion() ?? false;
  const count = projects.length;
  const { scrollYProgress } = useScroll({
    target: deckRef,
    offset: ['start start', 'end end'],
  });
  // Critically damped spring: tracks scroll tightly without overshooting
  const progress = useSpring(scrollYProgress, {
    stiffness: 380,
    damping: 48,
    mass: 0.35,
  });

  if (count === 0) return null;

  const heightVh = count === 1 ? 105 : Math.max(2, count) * 95;

  return (
    <div
      ref={deckRef}
      className="relative w-full"
      style={{ height: `${heightVh}svh` }}
      aria-label="Scroll stacking project showcase"
    >
      <div className="sticky top-0 grid h-[100svh] place-items-center overflow-hidden px-5 [perspective:1800px] sm:px-8 lg:px-12">
        {projects.map((project, index) => (
          <DeckCard
            key={project._id || project.slug || index}
            project={project}
            index={index}
            count={count}
            progress={progress}
            still={reduce}
            ground={ground}
            accentColor={accentColor}
          />
        ))}
      </div>
    </div>
  );
}

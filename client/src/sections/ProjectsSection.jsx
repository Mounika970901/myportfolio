import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';
import { ScrollStackingDeck } from '../components/ScrollStackingDeck.jsx';

export function ProjectsSection() {
  const { projects, settings } = usePortfolio();
  const { activePalette } = useTheme();
  const copy = settings?.copy || {};

  return (
    <section
      id="projects"
      aria-label="Selected Projects"
      className="relative scroll-mt-20 pt-20 lg:pt-28"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionIndex number="03" label={copy.projectsLabel || 'Selected Work'} />
            <h2 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              {copy.projectsHeading || 'Projects & Case Studies'}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="flex items-center gap-4 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
              <span>
                {projects.length} Published {projects.length === 1 ? 'Work' : 'Works'}
              </span>
              {projects.length > 1 && (
                <>
                  <span className="h-px w-5 bg-[var(--border-strong)]" />
                  <span className="text-[var(--accent)]">Scroll to deal deck</span>
                </>
              )}
            </div>
          </Reveal>
        </div>

        <Hairline className="mt-10" />
      </div>

      {projects.length === 0 ? (
        <div className="mx-auto max-w-[1380px] px-5 py-20 text-center sm:px-8 lg:px-12">
          <p className="font-heading text-xl text-[var(--text-secondary)]">
            No published projects yet.
          </p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Projects added or imported via the Admin CMS will appear here automatically.
          </p>
        </div>
      ) : (
        <ScrollStackingDeck
          projects={projects}
          ground={activePalette.bg}
          accentColor={activePalette.accent}
        />
      )}
    </section>
  );
}

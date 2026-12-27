import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';

export function ExperienceSection() {
  const { experience, settings } = usePortfolio();
  const copy = settings?.copy || {};

  if (experience.length === 0) return null;

  return (
    <section
      id="experience"
      className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 lg:py-28"
      aria-label="Experience and Leadership"
    >
      <div className="mx-auto max-w-[1380px] scroll-mt-20 px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <Reveal>
              <SectionIndex number="04" label={copy.experienceLabel || 'Timeline'} />
              <h2 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
                {copy.experienceHeading || 'Experience & Leadership'}
              </h2>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--text-secondary)]">
                {copy.experienceDescription ||
                  'Academic team leadership and campus event coordination experience.'}
              </p>
            </Reveal>
          </div>

          <div className="lg:col-span-8">
            <Hairline />
            <div className="relative border-l border-[var(--border-hairline)] pl-7 sm:pl-10">
              {experience.map((item, idx) => (
                <Reveal key={item._id} delay={idx * 0.08}>
                  <article className="group relative border-b border-[var(--border-hairline)] py-9 last:border-b-0">
                    {/* Timeline node */}
                    <span
                      aria-hidden="true"
                      className="absolute -left-[32px] top-11 h-2.5 w-2.5 border border-[var(--accent)] bg-[var(--bg-surface)] transition-colors duration-200 group-hover:bg-[var(--accent)] sm:-left-[45px]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-2.5 py-0.5 font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
                        {item.type === 'volunteer'
                          ? 'Volunteer'
                          : item.type === 'leadership'
                          ? 'Leadership'
                          : 'Experience'}
                      </span>
                      {item.period && (
                        <span className="font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                          {item.period}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 font-heading text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-[26px]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
                      {item.organization}
                    </p>

                    {item.description && (
                      <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {item.description}
                      </p>
                    )}

                    {item.responsibilities?.length > 0 && (
                      <ul className="mt-5 grid gap-2 text-sm text-[var(--text-primary)] sm:grid-cols-2">
                        {item.responsibilities.map((resp) => (
                          <li key={resp} className="flex items-baseline gap-2.5">
                            <span className="h-1 w-1 shrink-0 translate-y-[-3px] bg-[var(--accent)]" />
                            <span className="leading-relaxed">{resp}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {item.relatedItems?.length > 0 && (
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                          Projects:
                        </span>
                        {item.relatedItems.map((rel) => (
                          <span
                            key={rel}
                            className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-2.5 py-0.5 font-mono-meta text-[10px] text-[var(--text-primary)]"
                          >
                            {rel}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

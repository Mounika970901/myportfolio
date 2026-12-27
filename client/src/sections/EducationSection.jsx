import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';
import { ArcList } from '../components/ArcList.jsx';

export function EducationSection() {
  const { education, settings } = usePortfolio();
  const copy = settings?.copy || {};

  return (
    <section
      id="education"
      className="mx-auto max-w-[1380px] scroll-mt-20 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
      aria-label="Education"
    >
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <Reveal>
          <SectionIndex number="05" label={copy.educationLabel || 'Academic Record'} />
          <h2 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
            {copy.educationHeading || 'Education'}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
            {copy.educationDescription ||
              'Foundation in Information Technology, Mathematics, Physics, and Chemistry. Explore each credential along the arc.'}
          </p>
        </Reveal>
      </div>

      <Hairline className="mt-10" />

      {education.length === 0 ? (
        <div className="border-b border-[var(--border-hairline)] py-16 text-center text-sm text-[var(--text-secondary)]">
          No published education records yet.
        </div>
      ) : (
        <Reveal delay={0.1} className="mt-12 lg:mt-16">
          <ArcList
            items={education}
            curve={0.62}
            spacing={100}
            visible={3}
            fade
            shrink
            blur
            imagePosition="left"
          />
        </Reveal>
      )}
    </section>
  );
}

import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';

export function AboutSection() {
  const { settings } = usePortfolio();
  const copy = settings?.copy || {};

  const aboutText =
    settings?.about ||
    'I am a motivated and detail-oriented B.Tech Information Technology graduate with an interest in software development, coding, and learning new technologies.\n\nI enjoy working on projects, collaborating with teams, solving problems, and continuously improving my technical skills. I have experience leading academic project teams and participating in college events.';

  const paragraphs = aboutText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      id="about"
      className="mx-auto max-w-[1380px] scroll-mt-20 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <Reveal>
            <SectionIndex number="01" label={copy.aboutLabel || 'About'} />
            <h2 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              {copy.aboutHeading || 'Grounded in fundamentals, built for clarity.'}
            </h2>
          </Reveal>
        </div>

        <div className="lg:col-span-7 lg:pl-6">
          <Reveal delay={0.08}>
            <div className="space-y-6 text-base leading-[1.85] text-[var(--text-secondary)]">
              {paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'font-heading text-xl font-normal leading-[1.55] text-[var(--text-primary)] sm:text-2xl'
                      : ''
                  }
                >
                  {para}
                </p>
              ))}
            </div>
          </Reveal>

          <Hairline className="mt-10" />

          <Reveal delay={0.16}>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div className="border-l border-[var(--accent)] pl-4">
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                  Discipline
                </p>
                <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                  Information Technology
                </p>
              </div>
              <div className="border-l border-[var(--border-strong)] pl-4">
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                  Graduation
                </p>
                <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                  B.Tech · 2026 (CGPA 8.3)
                </p>
              </div>
              <div className="border-l border-[var(--border-strong)] pl-4">
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                  Base
                </p>
                <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                  {settings?.location || 'Hyderabad, Telangana, India'}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

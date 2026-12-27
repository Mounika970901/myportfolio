import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';

const DEFAULT_LANGUAGES = [
  { name: 'English', proficiency: 'Professional' },
  { name: 'Telugu', proficiency: 'Native' },
  { name: 'Hindi', proficiency: 'Working Proficiency' },
];

export function LanguagesSection() {
  const { settings } = usePortfolio();
  const languages = settings?.languages?.length ? settings.languages : DEFAULT_LANGUAGES;
  const copy = settings?.copy || {};

  return (
    <section
      id="languages"
      className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
      aria-label="Languages"
    >
      <Hairline />
      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <Reveal>
            <SectionIndex number="07" label={copy.languagesLabel || 'Languages'} />
          </Reveal>
        </div>

        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {languages.map((lang, idx) => (
              <Reveal key={lang.name} delay={idx * 0.08}>
                <div className="border-t border-[var(--border-strong)] pt-4 transition-colors hover:border-[var(--accent)]">
                  <p className="font-heading text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                    {lang.name}
                  </p>
                  <p className="mt-1.5 font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">
                    {lang.proficiency}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

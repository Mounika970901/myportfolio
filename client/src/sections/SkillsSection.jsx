import { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';
import ScrollVelocity from '../components/ScrollVelocity.jsx';
import { padIndex } from '../utils/formatters.js';

const DEFAULT_SKILLS = [
  { category: 'Programming Language', items: ['Python'] },
  { category: 'Web Development', items: ['HTML', 'CSS', 'JavaScript'] },
  { category: 'Database', items: ['SQL'] },
  { category: 'Soft Skills', items: ['Communication', 'Leadership', 'Time Management', 'Teamwork'] },
];

export function SkillsSection() {
  const { settings } = usePortfolio();
  const copy = settings?.copy || {};
  const groups = settings?.skills?.length ? settings.skills : DEFAULT_SKILLS;
  const [activeCategory, setActiveCategory] = useState('ALL');

  const technicalItems = groups
    .filter((g) => !/soft/i.test(g.category))
    .flatMap((g) => g.items || []);
  const softItems = groups
    .filter((g) => /soft/i.test(g.category))
    .flatMap((g) => g.items || []);

  const row1 = technicalItems.length > 0 ? technicalItems.join('  ·  ') : groups.flatMap((g) => g.items).join('  ·  ');
  const row2 = softItems.length > 0 ? softItems.join('  ·  ') : row1;

  const visibleGroups =
    activeCategory === 'ALL' ? groups : groups.filter((g) => g.category === activeCategory);

  return (
    <section
      id="skills"
      className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 lg:py-28"
      aria-label="Technical and Soft Skills"
    >
      <div className="mx-auto max-w-[1380px] scroll-mt-20 px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionIndex number="02" label={copy.skillsLabel || 'Capabilities'} />
            <h2 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              {copy.skillsHeading || 'Tools & Strengths'}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              {copy.skillsDescription ||
                'Core programming languages, web technologies, databases, and collaborative strengths. Drag the bands or scroll to accelerate.'}
            </p>
          </Reveal>
        </div>

        <Hairline className="mt-10" />
      </div>

      {/* Kinetic velocity marquee */}
      <div className="my-12 border-b border-[var(--border-hairline)] pb-12 lg:my-14 lg:pb-14">
        <ScrollVelocity
          texts={[row1, row2]}
          velocity={64}
          skewWithVelocity={14}
          scaleWithVelocity={0.14}
          outlineAlternate
          fadeEdges
          pauseOnHover
          draggable
          numCopies={6}
          gap={44}
          separator={<span className="text-[var(--accent)]">✦</span>}
          color="var(--text-primary)"
          className="font-heading italic"
        />
      </div>

      {/* Interactive category filter & technical ledger */}
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('ALL')}
            className={`border px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.18em] transition-colors ${
              activeCategory === 'ALL'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({groups.reduce((n, g) => n + (g.items?.length || 0), 0)})
          </button>
          {groups.map((g) => (
            <button
              key={g.category}
              type="button"
              onClick={() => setActiveCategory(g.category)}
              className={`border px-3 py-1.5 font-mono-meta text-[10px] uppercase tracking-[0.18em] transition-colors ${
                activeCategory === g.category
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
              }`}
            >
              {g.category}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {visibleGroups.map((group, idx) => (
            <Reveal key={group.category} delay={idx * 0.04}>
              <div className="grid gap-4 py-7 sm:grid-cols-12 sm:items-baseline">
                <div className="flex items-baseline gap-3 sm:col-span-4">
                  <span className="font-mono-meta text-[11px] text-[var(--accent)]">
                    {padIndex(idx)}
                  </span>
                  <h3 className="font-mono-meta text-xs font-medium uppercase tracking-[0.18em] text-[var(--text-primary)]">
                    {group.category}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-3 sm:col-span-8">
                  {(group.items || []).map((skill) => (
                    <span
                      key={skill}
                      className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-4 py-2 font-heading text-lg font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] sm:text-xl"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

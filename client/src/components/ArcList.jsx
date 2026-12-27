import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { getInitials, safeExternalUrl } from '../utils/formatters.js';

const SPRING = { type: 'spring', stiffness: 300, damping: 32, mass: 0.65 };

/**
 * Interactive Arc List component (JavaScript + Framer Motion) inspired by React Bits Pro Arc List.
 * Curves items dynamically along an arc beside an editorial preview panel on desktop,
 * and smoothly switches to a horizontal selector below the preview on narrow (< 640px) screens.
 */
export function ArcList({
  items = [],
  curve = 0.62,
  spacing = 104,
  visible = 3,
  fade = true,
  shrink = true,
  blur = true,
  imagePosition = 'left',
  className = '',
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef(null);
  const touchStartX = useRef(null);
  const reduceMotion = useReducedMotion() ?? false;

  // Keep active index within bounds if Admin CMS adds/deletes education records live
  useEffect(() => {
    if (items.length === 0) return;
    if (activeIndex >= items.length) {
      setActiveIndex(items.length - 1);
    }
  }, [items.length, activeIndex]);

  // Responsive auto mode (< 640px -> horizontal mode)
  useEffect(() => {
    const check = () => {
      const width = containerRef.current?.clientWidth || window.innerWidth;
      setIsMobile(width < 640);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const step = useCallback(
    (delta) => {
      if (items.length <= 1) return;
      setActiveIndex((prev) => (prev + delta + items.length) % items.length);
    },
    [items.length]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' || (isMobile && e.key === 'ArrowRight')) {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowUp' || (isMobile && e.key === 'ArrowLeft')) {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(items.length - 1);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 36) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const activeItem = items[activeIndex];
  const bend = Math.max(0, Math.min(1, curve));
  const arcDirection = imagePosition === 'right' ? -1 : 1;

  const listItems = useMemo(
    () =>
      items.map((item, idx) => {
        const offset = idx - activeIndex;
        const dist = Math.abs(offset);
        return { item, idx, offset, dist };
      }),
    [items, activeIndex]
  );

  if (!items.length || !activeItem) return null;

  const imageUrl = safeExternalUrl(activeItem.image?.url);
  const logoUrl = safeExternalUrl(activeItem.logo?.url);

  const previewPanel = (
    <div className="relative overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeItem._id || activeIndex}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.985 }}
          transition={reduceMotion ? { duration: 0.2 } : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex aspect-[4/3] w-full flex-col justify-between sm:aspect-[5/4]"
        >
          {imageUrl ? (
            <>
              <img
                src={imageUrl}
                alt={activeItem.image?.alt || activeItem.institution}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#171614]/88 via-[#171614]/55 to-transparent p-6 pt-16 text-[#f6f3ee]">
                <div className="flex items-center gap-3">
                  {logoUrl && (
                    <img
                      src={logoUrl}
                      alt={activeItem.logo?.alt || `${activeItem.institution} logo`}
                      className="h-9 w-9 bg-white/95 object-contain p-1"
                    />
                  )}
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-white/75">
                    {activeItem.grade || activeItem.year}
                  </span>
                </div>
                <p className="mt-2 font-serif-editorial text-2xl font-normal leading-tight">
                  {activeItem.qualification}
                </p>
                <p className="mt-1 text-xs text-white/80">{activeItem.institution}</p>
              </div>
            </>
          ) : (
            <div className="swiss-grid-bg flex h-full flex-col justify-between bg-[var(--bg-surface)] p-6 sm:p-8 lg:p-9">
              {/* Top plate header */}
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-paper)]">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={activeItem.logo?.alt || `${activeItem.institution} logo`}
                      className="h-full w-full object-contain p-1.5"
                    />
                  ) : (
                    <span className="font-serif-editorial text-lg italic text-[var(--text-primary)]">
                      {getInitials(activeItem.institution)}
                    </span>
                  )}
                </div>

                <div className="text-right">
                  {activeItem.grade && (
                    <span className="inline-block border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 font-mono-meta text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
                      {activeItem.grade}
                    </span>
                  )}
                  {activeItem.year && (
                    <p className="mt-2 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                      {activeItem.year}
                    </p>
                  )}
                </div>
              </div>

              {/* Center qualification typography */}
              <div className="my-auto py-4">
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  Record {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                </p>
                <h3 className="mt-3 font-serif-editorial text-3xl font-normal italic leading-[1.12] text-[var(--text-primary)] sm:text-4xl">
                  {activeItem.qualification}
                </h3>
                <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
                  {activeItem.institution}
                </p>
                {activeItem.affiliation && (
                  <p className="mt-1 font-mono-meta text-[11px] text-[var(--text-muted)]">
                    {activeItem.affiliation}
                  </p>
                )}
                {activeItem.description && (
                  <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {activeItem.description}
                  </p>
                )}
              </div>

              {/* Footer line */}
              <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                <span>{activeItem.location || 'Telangana, India'}</span>
                <span className="text-[var(--accent)]">Academic Credential</span>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="interactive arc list"
      aria-label="Academic records"
      className={`outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${className}`}
    >
      {isMobile ? (
        /* Horizontal mode for narrow screens (< 640px) — never blocks vertical page scroll */
        <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="space-y-5">
          {previewPanel}

          <div className="relative overflow-hidden border-t border-b border-[var(--border-hairline)] py-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous education record"
                disabled={items.length <= 1}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-paper)] disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="relative flex flex-1 flex-col items-center overflow-hidden px-2 text-center">
                <p className="truncate w-full font-serif-editorial text-lg text-[var(--text-primary)]">
                  {activeItem.qualification}
                </p>
                <p className="truncate w-full font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                  {activeItem.grade || activeItem.year || `${activeIndex + 1} / ${items.length}`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next education record"
                disabled={items.length <= 1}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-paper)] disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2">
              {items.map((it, idx) => (
                <button
                  key={it._id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Select ${it.qualification}`}
                  className={`h-1.5 transition-all ${
                    idx === activeIndex
                      ? 'w-7 bg-[var(--accent)]'
                      : 'w-2 bg-[var(--border-strong)]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Vertical Arc List mode beside preview image/plate */
        <div className="grid items-center gap-10 md:grid-cols-12 lg:gap-14">
          <div className={`md:col-span-6 ${imagePosition === 'right' ? 'md:order-2' : 'md:order-1'}`}>
            {previewPanel}
          </div>

          <div
            className={`relative flex flex-col justify-center md:col-span-6 ${
              imagePosition === 'right' ? 'md:order-1 md:items-end' : 'md:order-2'
            }`}
          >
            {/* Curved vertical arc track */}
            <div
              className="relative w-full"
              style={{
                height: `${(Math.min(Math.max(1, items.length - 1), visible) * 2) * spacing + 128}px`,
              }}
            >
              {listItems.map(({ item, idx, offset, dist }) => {
                const isActive = idx === activeIndex;
                const isOut = dist > visible;

                // Parabolic horizontal bend mimicking the curved arc geometry
                const y = offset * spacing;
                const x = reduceMotion ? 0 : Math.pow(Math.min(dist, visible), 1.55) * 34 * bend * arcDirection;
                const rotate = reduceMotion ? 0 : offset * 4.5 * bend * arcDirection;
                const scale = reduceMotion || !shrink ? 1 : Math.max(0.76, 1 - dist * 0.085);
                const opacity = isOut
                  ? 0
                  : !fade
                  ? 1
                  : isActive
                  ? 1
                  : Math.max(0.28, 1 - dist * 0.28);
                const blurPx = reduceMotion || !blur || isActive ? 0 : Math.min(2.6, dist * 1.15);

                return (
                  <motion.button
                    key={item._id || idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    aria-current={isActive ? 'true' : undefined}
                    initial={false}
                    animate={{
                      x,
                      y,
                      rotate,
                      scale,
                      opacity,
                      filter: `blur(${blurPx}px)`,
                    }}
                    transition={reduceMotion ? { duration: 0.18 } : SPRING}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: imagePosition === 'right' ? 'auto' : 0,
                      right: imagePosition === 'right' ? 0 : 'auto',
                      marginTop: -36,
                      transformOrigin: imagePosition === 'right' ? 'right center' : 'left center',
                    }}
                    className={`group flex w-full max-w-[460px] flex-col gap-1 border-b pb-3 text-left transition-colors ${
                      imagePosition === 'right' ? 'items-end text-right' : 'items-start text-left'
                    } ${
                      isActive
                        ? 'border-[var(--accent)]'
                        : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 font-mono-meta text-[10px] uppercase tracking-[0.2em]">
                      <span className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {item.grade && (
                        <>
                          <span className="h-px w-4 bg-[var(--border-strong)]" />
                          <span className={isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}>
                            {item.grade}
                          </span>
                        </>
                      )}
                    </div>

                    <span
                      className={`font-serif-editorial text-2xl font-normal leading-tight transition-colors lg:text-[28px] ${
                        isActive
                          ? 'italic text-[var(--accent)]'
                          : 'text-[var(--text-primary)] group-hover:text-[var(--accent)]'
                      }`}
                    >
                      {item.qualification}
                    </span>

                    <span className="line-clamp-1 text-xs text-[var(--text-secondary)]">
                      {item.institution}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Subtle step controls + hint */}
            {items.length > 1 && (
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous academic record"
                  className="flex h-8 w-8 items-center justify-center border border-[var(--border-strong)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next academic record"
                  className="flex h-8 w-8 items-center justify-center border border-[var(--border-strong)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <span className="ml-2 font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                  Click, hover or use ↑↓ keys
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

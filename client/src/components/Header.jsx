import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { getInitials } from '../utils/formatters.js';

const NAV_ITEMS = [
  { id: 'about', label: 'About', href: '/#about' },
  { id: 'skills', label: 'Skills', href: '/#skills' },
  { id: 'projects', label: 'Work', href: '/#projects' },
  { id: 'experience', label: 'Experience', href: '/#experience' },
  { id: 'education', label: 'Education', href: '/#education' },
  { id: 'contact', label: 'Contact', href: '/#contact' },
];

export function Header() {
  const { settings } = usePortfolio();
  const { isDark, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState('');
  const location = useLocation();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  // Active section indicator via IntersectionObserver
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveId('');
      return undefined;
    }
    const ids = NAV_ITEMS.map((i) => i.id);
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (elements.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.2, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [location.pathname, settings]);

  const fullName = settings?.fullName || 'Peethani Mounika';
  const initials = getInitials(fullName) || 'PM';
  const availability = settings?.availabilityLabel || 'Open to Roles';

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
        scrolled
          ? 'border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/92 backdrop-blur-md'
          : 'border-b border-transparent bg-[var(--bg-paper)]'
      }`}
    >
      {/* Top scroll progress indicator */}
      <motion.div
        style={{ scaleX, transformOrigin: '0% 50%' }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)]"
      />

      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        {/* Left: Monogram + Name */}
        <Link to="/" className="group flex shrink-0 items-center gap-3" aria-label={fullName}>
          <span className="relative flex h-8 w-8 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] font-heading text-xs font-semibold tracking-wider text-[var(--text-primary)] transition-colors duration-200 group-hover:border-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-ink)]">
            {initials}
          </span>
          <span className="hidden font-mono-meta text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--text-primary)] sm:inline">
            {fullName}
          </span>
        </Link>

        {/* Center: Primary navigation with active underline */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`relative py-1 font-mono-meta text-[11px] uppercase tracking-[0.16em] transition-colors ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-dot"
                    className="absolute inset-x-0 -bottom-1 mx-auto h-[2px] w-full bg-[var(--accent)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right: Theme toggle & Availability */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
          <span
            title={availability}
            className="hidden items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] xl:inline-flex"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
            </span>
            <span className="max-w-[140px] truncate">{availability}</span>
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="relative flex h-8 w-8 items-center justify-center overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isDark ? 'moon' : 'sun'}
                initial={{ opacity: 0, rotate: -60, scale: 0.65 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 60, scale: 0.65 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center"
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </motion.span>
            </AnimatePresence>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex h-8 w-8 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-paper)] lg:hidden"
          >
            <nav className="flex flex-col px-6 py-5">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between border-b border-[var(--border-hairline)] py-3.5 font-mono-meta text-xs uppercase tracking-[0.18em] text-[var(--text-primary)] last:border-b-0"
                >
                  <span>{item.label}</span>
                  {activeId === item.id && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                </a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

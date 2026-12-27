import { motion } from 'framer-motion';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function Reveal({ children, delay = 0, y = 18, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Hairline({ className = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.75, delay, ease: EDITORIAL_EASE }}
      style={{ transformOrigin: 'left' }}
      className={`h-px w-full bg-[var(--border-hairline)] ${className}`}
    />
  );
}

export function SectionIndex({ number, label }) {
  return (
    <div className="inline-flex items-center gap-3 font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
      <span className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--accent)]">
        {number}
      </span>
      <span className="h-px w-5 bg-[var(--border-strong)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

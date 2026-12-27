import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export function ConfirmDialog({
  open,
  title = 'Confirm action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-serif-editorial text-xl text-[var(--text-primary)]">{title}</h3>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close dialog"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{message}</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="border border-[var(--border-strong)] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={`px-4 py-2 text-xs uppercase tracking-[0.14em] text-white transition-colors disabled:opacity-50 ${
                  destructive
                    ? 'bg-[var(--accent)] hover:opacity-90'
                    : 'bg-[var(--bg-ink)] hover:opacity-90'
                }`}
              >
                {busy ? 'Working...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


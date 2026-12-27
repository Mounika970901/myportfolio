import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, ExternalLink, Download } from 'lucide-react';

export function Lightbox({ isOpen, onClose, items = [], activeIndex = 0, onChangeIndex }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, items.length, activeIndex, onChangeIndex]);

  const current = items[activeIndex];

  return (
    <AnimatePresence>
      {isOpen && current && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={current.title || 'Media preview'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex flex-col bg-[#141311]/95 text-[#f6f3ee]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between border-b border-white/10 px-6 py-4"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{current.title || current.alt || 'Preview'}</p>
              {items.length > 1 && (
                <p className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-white/55">
                  {activeIndex + 1} / {items.length}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {current.url && (
                <a
                  href={current.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-1.5 text-xs uppercase tracking-[0.14em] hover:border-white/50 transition-colors"
                >
                  {current.resourceType === 'raw' ? (
                    <>
                      <Download className="h-3.5 w-3.5" /> Open PDF
                    </>
                  ) : (
                    <>
                      <ExternalLink className="h-3.5 w-3.5" /> Full Size
                    </>
                  )}
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="flex h-9 w-9 items-center justify-center border border-white/20 hover:bg-white/10 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-1 items-center justify-center p-4 sm:p-10 overflow-hidden"
          >
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                aria-label="Previous image"
                className="absolute left-4 z-10 flex h-11 w-11 items-center justify-center border border-white/20 bg-black/40 hover:bg-white/15 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {current.resourceType === 'raw' ? (
              <iframe
                src={current.url}
                title={current.title || 'Certificate PDF'}
                className="h-[80vh] w-full max-w-4xl border border-white/15 bg-white"
              />
            ) : (
              <motion.img
                key={current.url}
                src={current.url}
                alt={current.alt || current.title || ''}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28 }}
                className="max-h-[82vh] max-w-full object-contain"
              />
            )}

            {items.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                aria-label="Next image"
                className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center border border-white/20 bg-black/40 hover:bg-white/15 transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import PosterCard from './PosterCard';

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
const number = (n) => String(n).padStart(2, '0');

/**
 * The open card, after the reference: the poster large on the left, details on the
 * right, the ring dimmed behind. A dialog: Escape closes, Tab stays inside, and focus
 * returns to whatever opened it.
 */
export default function VortexPreview({ items, index, onChange, onClose }) {
  const item = index === null ? null : items[index];
  const panelRef = useRef(null);
  const reduce = useReducedMotion();
  const open = item !== null;
  const step = (delta) => onChange((index + delta + items.length) % items.length);

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;
    panel?.querySelector(FOCUSABLE)?.focus();
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' || !panel) return;
      const focusable = [...panel.querySelectorAll(FOCUSABLE)];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  const titleId = 'vortex-preview-title';

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          key="preview"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.25 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-ink/80 backdrop-blur-[3px]"
        >
          <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative mx-auto grid min-h-full max-w-7xl items-center gap-8 px-5 py-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14 lg:px-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-5 top-5 rounded-full border border-cream/25 p-2.5 text-cream transition-colors hover:border-cream lg:right-8"
            >
              <X size={18} aria-hidden="true" />
            </button>

            <motion.div
              key={item.key}
              initial={reduce ? false : { opacity: 0, scale: 0.82, x: -40, rotateY: 18 }}
              animate={{ opacity: 1, scale: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformPerspective: 1200 }}
            >
              <PosterCard item={item} className="drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]" />
            </motion.div>

            <motion.div
              key={`${item.key}-text`}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: reduce ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-cream/80">
                <span className="size-2 rounded-full bg-cream" aria-hidden="true" />
                {item.label} · {number(index + 1)} / {number(items.length)}
              </p>
              <h2 id={titleId} className="mt-3 font-display text-[clamp(3rem,6vw,5.5rem)] font-extrabold leading-[0.9]">
                {item.label}
              </h2>
              <p className="mt-2 text-lg font-semibold capitalize text-cream">{item.line}</p>
              <p className="mt-4 max-w-md text-ink-muted">{item.description}</p>

              <dl className="mt-8 max-w-md text-sm">
                <div className="flex justify-between gap-6 border-t border-ink-line py-3">
                  <dt className="text-ink-muted">Covers</dt>
                  <dd className="text-right font-semibold text-cream">{item.kinds}</dd>
                </div>
                <div className="flex justify-between gap-6 border-y border-ink-line py-3">
                  <dt className="text-ink-muted">Tickets</dt>
                  <dd className="text-right font-semibold text-cream">Cancel any time before it starts</dd>
                </div>
              </dl>

              <div className="mt-8 flex max-w-md items-center justify-between gap-4">
                <Link
                  to={item.href}
                  className="inline-flex items-center gap-2 rounded-full bg-cream/15 px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-cream/25"
                >
                  Browse {item.label} events
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous"
                    className="rounded-full border border-cream/25 p-2.5 text-cream transition-colors hover:border-cream"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next"
                    className="rounded-full border border-cream/25 p-2.5 text-cream transition-colors hover:border-cream"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

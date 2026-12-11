import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../utils/format';

const ICONS = { success: CheckCircle2, error: XCircle, info: Info };
const COLORS = { success: 'text-go', error: 'text-stop', info: 'text-flare' };

/** Renders the toast stack. aria-live makes screen readers announce each one. */
export default function ToastViewport({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-3 sm:left-auto sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone];
        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-dusk-line bg-dusk px-4 py-3 shadow-lg shadow-black/30 [animation:toast-in_180ms_ease-out]"
          >
            <Icon size={20} className={cn('mt-0.5 shrink-0', COLORS[toast.tone])} aria-hidden="true" />
            <p className="flex-1 text-sm text-ivory">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="-mr-1 rounded p-1 text-smoke hover:text-ivory"
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

import { useState } from 'react';
import { X } from 'lucide-react';
import { API_MODE } from '../../services/config';

const HIDDEN_KEY = 'afterhours.demoNoticeHidden';

function wasHidden() {
  try {
    return sessionStorage.getItem(HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * In demo mode (VITE_API_MODE=mock) the site runs on sample data kept in the browser.
 * This says so on every page, so nobody mistakes the demo for the real backend.
 * It can be hidden for the rest of the visit. In live mode it renders nothing.
 */
export default function DemoNotice({ mode = API_MODE }) {
  const [hidden, setHidden] = useState(wasHidden);
  if (mode !== 'mock' || hidden) return null;

  function hide() {
    setHidden(true);
    try {
      sessionStorage.setItem(HIDDEN_KEY, '1');
    } catch {
      // Storage unavailable: hidden for this page only.
    }
  }

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full border border-ink-line bg-ink/90 py-1.5 pl-4 pr-1.5 text-xs text-ink-muted shadow-lg backdrop-blur-md"
    >
      <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
      <span>Demo: sample data, not connected to the live backend</span>
      <button
        type="button"
        onClick={hide}
        aria-label="Hide demo notice"
        className="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-cream/10 hover:text-cream"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

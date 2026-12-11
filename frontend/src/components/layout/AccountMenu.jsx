import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/** The avatar button with Profile and Log out. Closes on outside click and Escape. */
export default function AccountMenu({ onLogout }) {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-dusk-line py-1 pl-1 pr-3 hover:border-smoke"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-ivory text-sm font-semibold text-ink">
          {initials(user?.name)}
        </span>
        <span className="hidden text-sm font-medium lg:inline">{user?.name?.split(' ')[0]}</span>
        <ChevronDown size={16} className="text-smoke" aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 rounded-xl border border-dusk-line bg-dusk p-2 shadow-xl shadow-black/40">
          <div className="border-b border-dusk-line px-3 pb-3 pt-1">
            <p className="font-semibold text-ivory">{user?.name}</p>
            <p className="truncate text-sm text-smoke">{user?.email}</p>
            {isAdmin && <p className="mt-1 text-xs font-semibold text-flare">Administrator</p>}
          </div>
          <Link
            role="menuitem"
            to="/profile"
            onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-midnight"
          >
            <User size={16} aria-hidden="true" /> Profile
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-midnight"
          >
            <LogOut size={16} aria-hidden="true" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

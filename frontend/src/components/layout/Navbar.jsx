import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { IS_MOCK } from '../../services/config';
import { ADMIN_LINKS, CUSTOMER_LINKS } from '../../routes/navigation';
import { cn } from '../../utils/format';
import Logo from '../ui/Logo';
import Button from '../ui/Button';
import AccountMenu from './AccountMenu';

const linkClass = ({ isActive }) =>
  cn(
    'rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-dusk text-ivory' : 'text-smoke hover:text-ivory',
  );

/** Top navigation. Links change with login state and role; collapses to a menu on mobile. */
export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = !isAuthenticated ? [] : isAdmin ? ADMIN_LINKS : CUSTOMER_LINKS;

  useEffect(() => setMobileOpen(false), [location.pathname]);

  function handleLogout() {
    logout();
    toast.info('You’re logged out.');
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-dusk-line/60 bg-midnight/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5">
        <Logo to={isAdmin ? '/admin' : '/'} />
        {IS_MOCK && (
          <span
            className="hidden rounded-full border border-amber/40 px-2.5 py-0.5 text-xs font-medium text-amber sm:inline"
            title="Running on the development mock API. Set VITE_API_MODE=live to use the real backend."
          >
            Demo data
          </span>
        )}

        {/* On admin pages at large widths the sidebar takes over these links. */}
        <ul className={cn('ml-auto hidden items-center gap-1 md:flex', isAdmin && location.pathname.startsWith('/admin') && 'lg:hidden')}>
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.end} className={linkClass}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={cn('ml-auto flex items-center gap-3 md:ml-0', isAdmin && location.pathname.startsWith('/admin') && 'lg:ml-auto')}>
          {isAuthenticated ? (
            <div className="hidden md:block">
              <AccountMenu onLogout={handleLogout} />
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Button variant="ghost" size="sm" to="/login">
                Log in
              </Button>
              <Button size="sm" to="/register">
                Create account
              </Button>
            </div>
          )}
          <button
            type="button"
            className="rounded-lg p-2 text-ivory md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-dusk-line bg-midnight px-5 pb-6 pt-3 md:hidden">
          {isAuthenticated && (
            <p className="py-2 text-sm text-smoke">
              Signed in as <span className="text-ivory">{user?.name}</span>
            </p>
          )}
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={({ isActive }) => cn('block py-3 text-lg', isActive ? 'text-flare' : 'text-ivory')}>
                  {link.label}
                </NavLink>
              </li>
            ))}
            {isAuthenticated ? (
              <>
                <li>
                  <Link to="/profile" className="block py-3 text-lg text-ivory">
                    Profile
                  </Link>
                </li>
                <li>
                  <button type="button" onClick={handleLogout} className="py-3 text-lg text-smoke">
                    Log out
                  </button>
                </li>
              </>
            ) : (
              <li className="mt-3 flex gap-3">
                <Button variant="secondary" to="/login" className="flex-1">
                  Log in
                </Button>
                <Button to="/register" className="flex-1">
                  Create account
                </Button>
              </li>
            )}
          </ul>
        </div>
      )}
    </header>
  );
}

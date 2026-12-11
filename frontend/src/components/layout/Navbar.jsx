import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { ADMIN_LINKS, CUSTOMER_LINKS, GUEST_LINKS } from '../../routes/navigation';
import { cn } from '../../utils/format';
import Logo from '../ui/Logo';
import Button from '../ui/Button';
import AccountMenu from './AccountMenu';

/** Is this nav link the current page? Hash links count only when the hash matches. */
function useIsActive() {
  const { pathname, hash } = useLocation();
  return (link) => {
    if (link.hash) {
      const [path, target] = link.to.split('#');
      return pathname === path && hash === `#${target}`;
    }
    if (link.end) return pathname === link.to;
    return pathname === link.to || pathname.startsWith(`${link.to}/`);
  };
}

/**
 * Top navigation. Links change with login state and role; the active link has
 * an underline that slides between links. Collapses to a sheet on mobile.
 */
export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = useIsActive();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = !isAuthenticated ? GUEST_LINKS : isAdmin ? ADMIN_LINKS : CUSTOMER_LINKS;
  const onAdminPage = isAdmin && location.pathname.startsWith('/admin');

  useEffect(() => setMobileOpen(false), [location.pathname, location.hash]);

  // Landing page: the vortex hero has its own header, so this bar stays out of the way
  // until the visitor scrolls past the hero.
  const landing = location.pathname === '/';
  const [overHero, setOverHero] = useState(landing);
  useEffect(() => {
    if (!landing) {
      setOverHero(false);
      return undefined;
    }
    const check = () => {
      const hero = document.querySelector('[data-vortex-pinned]');
      setOverHero(Boolean(hero) && hero.getBoundingClientRect().bottom > 80);
    };
    check();
    const frame = requestAnimationFrame(check);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [landing]);

  function handleLogout() {
    logout();
    toast.info('You’re logged out.');
    navigate('/');
  }

  return (
    <header
      className={cn(
        'top-0 z-40 border-b border-ink-line/70 bg-ink/85 backdrop-blur-md transition-transform duration-300',
        landing ? 'fixed inset-x-0' : 'sticky',
        overHero && '-translate-y-full',
      )}
      inert={overHero || undefined}
    >
      <nav aria-label="Main" className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-5">
        <Logo to={isAdmin ? '/admin' : '/'} />

        {/* On admin pages at large widths the sidebar takes over these links. */}
        <ul className={cn('ml-auto hidden items-center gap-1 md:flex', onAdminPage && 'lg:hidden')}>
          {links.map((link) => {
            const active = isActive(link);
            return (
              <li key={link.to} className="relative">
                <NavLink
                  to={link.to}
                  end={link.end}
                  className={cn(
                    'block px-3.5 py-2 text-sm font-semibold transition-colors',
                    active ? 'text-cream' : 'text-ink-muted hover:text-cream',
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </NavLink>
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3.5 -bottom-0.5 h-[3px] rounded-full bg-orange"
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        <div className={cn('ml-auto flex items-center gap-3 md:ml-4', onAdminPage && 'lg:ml-auto')}>
          {isAuthenticated ? (
            <div className="hidden md:block">
              <AccountMenu onLogout={handleLogout} />
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-cream hover:text-lime">
                Sign in
              </Link>
              <Button size="sm" to="/events">
                Explore events <ArrowUpRight size={16} aria-hidden="true" />
              </Button>
            </div>
          )}
          <button
            type="button"
            className="rounded-xl p-2 text-cream md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-ink-line bg-ink md:hidden"
          >
            <div className="px-5 pb-7 pt-3">
              {isAuthenticated && (
                <p className="py-2 text-sm text-ink-muted">
                  Signed in as <span className="text-cream">{user?.name}</span>
                </p>
              )}
              <ul className="flex flex-col">
                {links.map((link) => (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      end={link.end}
                      className={cn('block py-3 font-display text-2xl font-extrabold uppercase', isActive(link) ? 'text-lime' : 'text-cream')}
                    >
                      {link.label}
                    </NavLink>
                  </li>
                ))}
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link to="/profile" className="block py-3 font-display text-2xl font-extrabold uppercase text-cream">
                        Profile
                      </Link>
                    </li>
                    <li>
                      <button type="button" onClick={handleLogout} className="py-3 text-lg font-semibold text-ink-muted">
                        Log out
                      </button>
                    </li>
                  </>
                ) : (
                  <li className="mt-4 flex gap-3">
                    <Button variant="outline" to="/login" className="flex-1">
                      Sign in
                    </Button>
                    <Button to="/events" className="flex-1">
                      Explore events
                    </Button>
                  </li>
                )}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

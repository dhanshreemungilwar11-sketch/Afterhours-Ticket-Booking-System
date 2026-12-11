import { Link } from 'react-router-dom';
import { SITE } from '../../config/site';
import { CATEGORIES } from '../../utils/categories';
import Logo from '../ui/Logo';

export default function Footer() {
  const socials = SITE.socials.filter((s) => s.url);
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-ink text-cream">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-10 pt-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs font-display text-2xl font-extrabold leading-tight">
            The city is your <span className="text-lime">playground.</span>
          </p>
          <p className="mt-3 max-w-xs text-sm text-ink-muted">{SITE.secondaryTagline} Concerts, conferences, sports and theatre, booked in a minute.</p>
        </div>

        <nav aria-label="Footer: explore">
          <h2 className="font-sans text-sm font-bold text-lime">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            <li>
              <Link className="hover:text-cream" to="/events">All events</Link>
            </li>
            {CATEGORIES.map((c) => (
              <li key={c.value}>
                <Link className="hover:text-cream" to={`/events?category=${c.value}`}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Footer: account">
          <h2 className="font-sans text-sm font-bold text-lime">Your account</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            <li><Link className="hover:text-cream" to="/bookings">My bookings</Link></li>
            <li><Link className="hover:text-cream" to="/profile">Profile</Link></li>
            <li><Link className="hover:text-cream" to="/login">Sign in</Link></li>
            <li><Link className="hover:text-cream" to="/register">Create account</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-sans text-sm font-bold text-lime">Organisers</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            <li><Link className="hover:text-cream" to="/#organisers">Host an event</Link></li>
            <li>
              <a className="hover:text-cream" href={`mailto:${SITE.organisersEmail}`}>
                {SITE.organisersEmail}
              </a>
            </li>
            {socials.map((s) => (
              <li key={s.label}>
                <a className="hover:text-cream" href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="pointer-events-none select-none whitespace-nowrap px-5 text-center font-display text-[10.5vw] font-black uppercase leading-[0.8] tracking-tighter text-ink-raised"
      >
        Afterhours
      </p>

      <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-ink-line px-5 py-6 text-xs text-ink-muted sm:flex-row sm:justify-between">
        <p>© {year} AFTERHOURS. Built for the Incubyte TDD kata.</p>
        <p>
          Photos from{' '}
          <a className="underline hover:text-cream" href="https://unsplash.com" target="_blank" rel="noreferrer">
            Unsplash
          </a>
          .
        </p>
      </div>
    </footer>
  );
}

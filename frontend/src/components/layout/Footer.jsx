import { Link } from 'react-router-dom';
import { IS_MOCK } from '../../services/config';
import Logo from '../ui/Logo';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-dusk-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-smoke">
            Discover. Reserve. Experience. Concerts, conferences, sports and theatre, booked in a minute.
          </p>
        </div>
        <div>
          <h2 className="font-sans text-sm font-semibold text-ivory">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm text-smoke">
            <li><Link className="hover:text-ivory" to="/events">All events</Link></li>
            <li><Link className="hover:text-ivory" to="/events?category=concert">Concerts</Link></li>
            <li><Link className="hover:text-ivory" to="/events?category=theatre">Theatre</Link></li>
            <li><Link className="hover:text-ivory" to="/events?category=sports">Sports</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-sans text-sm font-semibold text-ivory">Your account</h2>
          <ul className="mt-3 space-y-2 text-sm text-smoke">
            <li><Link className="hover:text-ivory" to="/bookings">My bookings</Link></li>
            <li><Link className="hover:text-ivory" to="/profile">Profile</Link></li>
            <li><Link className="hover:text-ivory" to="/register">Create account</Link></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-dusk-line px-5 py-6 text-xs text-smoke sm:flex-row sm:justify-between">
        <p>AFTERHOURS, built for the Incubyte TDD kata.</p>
        {IS_MOCK && <p>Running on development mock data. No real events or payments.</p>}
      </div>
    </footer>
  );
}

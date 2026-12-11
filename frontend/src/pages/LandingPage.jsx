import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Search, Ticket } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useEvents } from '../hooks/useEvents';
import { getAvailability } from '../utils/bookingRules';
import SearchBar from '../components/events/SearchBar';
import EventGrid from '../components/events/EventGrid';
import VortexHero from '../components/vortex/VortexHero';
import Marquee from '../components/ui/Marquee';
import Button from '../components/ui/Button';
import { SITE } from '../config/site';
import BookingModal from '../components/booking/BookingModal';

const STEPS = [
  { icon: Search, title: 'Find your night', text: 'Search by name, venue, date or price, or browse a category.' },
  { icon: Ticket, title: 'Pick your seats', text: 'Choose how many tickets you need. You see the total before you confirm.' },
  { icon: CalendarCheck, title: 'Show up, or change plans', text: 'Your tickets live in My bookings. Cancel any time before the event starts.' },
];

/** Upcoming and selling-fast events. The events API needs a login, so guests see a prompt instead. */
function EventsPreview() {
  const [bookingEvent, setBookingEvent] = useState(null);
  const { events, loading, error, reload } = useEvents({});
  const upcoming = events.slice(0, 3);
  const sellingFast = events.filter((e) => getAvailability(e).status === 'few').slice(0, 3);

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pt-32" aria-labelledby="upcoming-heading">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="upcoming-heading" className="display-lg">
            Coming up next
          </h2>
          <Link to="/events" className="shrink-0 font-semibold text-flare hover:underline">
            See all events
          </Link>
        </div>
        <EventGrid
          events={upcoming}
          loading={loading}
          error={error}
          onRetry={reload}
          onBook={setBookingEvent}
          emptyTitle="No upcoming events yet"
          emptyMessage="New events are added often. Check back soon."
        />
      </section>

      {sellingFast.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-32" aria-labelledby="fast-heading">
          <h2 id="fast-heading" className="display-lg">
            Selling fast
          </h2>
          <p className="mb-8 mt-2 text-smoke">Fewer than 20 seats left. Book soon if you want to go.</p>
          <EventGrid events={sellingFast} loading={false} error={null} onBook={setBookingEvent} />
        </section>
      )}

      <BookingModal event={bookingEvent} onClose={() => setBookingEvent(null)} onBooked={reload} onStale={reload} />
    </>
  );
}

function GuestPreview() {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-32">
      <div className="grid items-center gap-8 rounded-[20px] border border-dusk-line bg-dusk/60 p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="display-lg">See what’s on this week</h2>
          <p className="mt-3 max-w-lg text-smoke">
            Create a free account to browse every upcoming event, check seats in real time and book in a minute.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <Button size="lg" to="/register">
            Create account
          </Button>
          <Button size="lg" variant="secondary" to="/login">
            Log in
          </Button>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const search = (q) => navigate(q.trim() ? `/events?q=${encodeURIComponent(q.trim())}` : '/events');

  return (
    <>
      <VortexHero />

      <div className="border-y border-ink-line py-6 text-cream [&_svg]:text-cream/40">
        <Marquee
          items={['Discover', 'Experience', 'Connect', 'Repeat']}
          highlight={['Discover', 'Experience', 'Repeat']}
          className="font-display text-4xl font-extrabold uppercase sm:text-6xl"
        />
      </div>

      <section className="mx-auto max-w-7xl px-5 pt-32" aria-labelledby="search-heading">
        <h2 id="search-heading" className="display-md">
          Know what you’re looking for?
        </h2>
        <div className="mt-6 max-w-2xl">
          <SearchBar value={query} onChange={setQuery} onSubmit={search} placeholder="Try “jazz”, “marathon” or “Hamlet”" />
        </div>
      </section>

      {isAuthenticated ? <EventsPreview /> : <GuestPreview />}

      <section id="about" className="mx-auto max-w-7xl px-5 pt-32" aria-labelledby="how-heading">
        <h2 id="how-heading" className="display-lg">
          How booking works
        </h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t border-dusk-line pt-6">
              <div className="flex items-center gap-3 text-flare">
                <span className="font-display text-5xl font-extrabold">{i + 1}</span>
                <step.icon size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-3xl">{step.title}</h3>
              <p className="mt-2 max-w-xs text-smoke">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="organisers" className="mx-auto max-w-7xl px-5 pb-8 pt-32" aria-labelledby="organisers-heading">
        <div className="rounded-[22px] border border-ink-line p-8 sm:p-14">
          <h2 id="organisers-heading" className="display-md">Host an event with AFTERHOURS</h2>
          <p className="mt-4 max-w-xl text-ink-muted">
            Events are listed by our team. Send the name, date, venue, ticket price and number of seats and we’ll set it up.
          </p>
          <p className="mt-6 font-semibold">
            Email{' '}
            <a className="text-orange underline decoration-2 underline-offset-4" href={`mailto:${SITE.organisersEmail}`}>
              {SITE.organisersEmail}
            </a>
          </p>
        </div>
      </section>
    </>
  );
}

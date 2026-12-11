import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Search, Ticket } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useEvents } from '../hooks/useEvents';
import { getAvailability } from '../utils/bookingRules';
import { CATEGORIES } from '../utils/format';
import SearchBar from '../components/events/SearchBar';
import EventGrid from '../components/events/EventGrid';
import EventArt from '../components/events/EventArt';
import HeroTicket from '../components/landing/HeroTicket';
import Button from '../components/ui/Button';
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
      <section className="mx-auto max-w-7xl px-5 pt-24" aria-labelledby="upcoming-heading">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="upcoming-heading" className="text-5xl sm:text-6xl">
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
        <section className="mx-auto max-w-7xl px-5 pt-24" aria-labelledby="fast-heading">
          <h2 id="fast-heading" className="text-5xl sm:text-6xl">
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
    <section className="mx-auto max-w-7xl px-5 pt-24">
      <div className="grid items-center gap-8 rounded-[20px] border border-dusk-line bg-dusk/60 p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-5xl sm:text-6xl">See what’s on this week</h2>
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
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const search = (q) => navigate(q.trim() ? `/events?q=${encodeURIComponent(q.trim())}` : '/events');

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-10 pt-14 lg:grid-cols-[1.25fr_1fr] lg:pt-20">
          <div>
            <p className="text-lg text-flare">Discover. Reserve. Experience.</p>
            <h1 className="mt-4 text-[3.6rem] leading-[0.88] sm:text-[5.5rem] xl:text-[6.6rem]">
              Your next unforgettable moment starts here.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-smoke">
              Concerts, conferences, sports and theatre. Find an event, pick your seats and keep every ticket in one place.
            </p>
            <div className="mt-8 max-w-xl">
              <SearchBar value={query} onChange={setQuery} onSubmit={search} placeholder="Try “jazz”, “marathon” or “Hamlet”" />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" to="/events">
                Discover events
              </Button>
              {!isAuthenticated && (
                <Button size="lg" variant="secondary" to="/register">
                  Create account
                </Button>
              )}
            </div>
          </div>
          <HeroTicket holderName={user?.name?.split(' ')[0] ?? 'You'} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-16" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-5xl sm:text-6xl">
          Pick your kind of night
        </h2>
        <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {CATEGORIES.map((category) => (
            <li key={category.value}>
              <Link
                to={`/events?category=${category.value}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-[18px] border border-dusk-line sm:aspect-[4/3]"
              >
                <EventArt event={{ id: category.value, eventCode: `CAT-${category.value}`, category: category.value }} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-midnight-deep/90 to-transparent p-5 pt-16">
                  <span className="font-display text-4xl font-extrabold">{category.label}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {isAuthenticated ? <EventsPreview /> : <GuestPreview />}

      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-24" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-5xl sm:text-6xl">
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
    </>
  );
}

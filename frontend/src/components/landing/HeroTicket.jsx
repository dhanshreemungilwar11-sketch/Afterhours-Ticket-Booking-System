import EventArt from '../events/EventArt';

const BACK_POSTERS = [
  { id: 'hero-a', eventCode: 'HERO-THEATRE', category: 'theatre' },
  { id: 'hero-b', eventCode: 'HERO-SPORTS-2', category: 'sports' },
];
const FRONT_POSTER = { id: 'hero-c', eventCode: 'HERO-CONCERT-7', category: 'concert' };

/**
 * The hero's signature moment: three tickets dealt onto the table, the front
 * one made out to the visitor. Decorative only, so it's hidden from screen readers.
 */
export default function HeroTicket({ holderName }) {
  return (
    <div className="relative mx-auto h-[430px] w-full max-w-[400px]" aria-hidden="true">
      {BACK_POSTERS.map((poster, i) => (
        <div
          key={poster.id}
          className="absolute inset-x-6 top-4 h-[360px] overflow-hidden rounded-[18px] border border-dusk-line opacity-0 [animation:deal-in_700ms_cubic-bezier(.2,.8,.2,1)_forwards]"
          style={{ '--rest-rotate': i === 0 ? '-9deg' : '7deg', animationDelay: `${i * 120}ms` }}
        >
          <EventArt event={poster} className="size-full" />
        </div>
      ))}

      <div
        className="ticket absolute inset-x-0 top-10 flex flex-col opacity-0 shadow-2xl shadow-black/50 [animation:deal-in_800ms_cubic-bezier(.2,.8,.2,1)_260ms_forwards]"
        style={{ '--notch-at': '68%', '--rest-rotate': '-2deg' }}
      >
        <div className="h-44 overflow-hidden rounded-t-[14px]">
          <EventArt event={FRONT_POSTER} className="size-full" />
        </div>
        <div className="px-6 pb-4 pt-5">
          <p className="text-sm text-ink-soft">Admit one</p>
          <p className="font-display text-4xl leading-none font-extrabold">{holderName}</p>
        </div>
        <div className="tear-line mx-4" />
        <div className="grid grid-cols-3 gap-2 px-6 py-4 text-sm">
          <div>
            <p className="text-ink-soft">Night</p>
            <p className="font-semibold">Any night</p>
          </div>
          <div>
            <p className="text-ink-soft">Seat</p>
            <p className="font-semibold">Your pick</p>
          </div>
          <div>
            <p className="text-ink-soft">Gate</p>
            <p className="font-semibold">Opens 7 pm</p>
          </div>
        </div>
      </div>
    </div>
  );
}

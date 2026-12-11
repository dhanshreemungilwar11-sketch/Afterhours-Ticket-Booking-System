import EventArt from '../events/EventArt';

const POSTER = { id: 'auth', eventCode: 'AFTERHOURS-AUTH', category: 'concert' };

/** Two-column frame shared by the login and register pages. */
export default function AuthShell({ title, intro, children, footer }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_minmax(0,460px)] lg:gap-16 lg:py-20">
      <div className="relative hidden overflow-hidden rounded-[20px] lg:block">
        <EventArt event={POSTER} className="absolute inset-0 size-full" />
        <div className="relative flex h-full flex-col justify-end bg-gradient-to-t from-midnight-deep/95 via-midnight-deep/40 to-transparent p-10">
          <p className="font-display text-6xl leading-[0.9] font-extrabold">Discover. Reserve. Experience.</p>
          <p className="mt-4 max-w-sm text-smoke">One account for concerts, conferences, sports and theatre near you.</p>
        </div>
      </div>
      <div>
        <h1 className="text-6xl">{title}</h1>
        {intro && <p className="mt-3 text-smoke">{intro}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 border-t border-dusk-line pt-6 text-sm text-smoke">{footer}</div>}
      </div>
    </section>
  );
}

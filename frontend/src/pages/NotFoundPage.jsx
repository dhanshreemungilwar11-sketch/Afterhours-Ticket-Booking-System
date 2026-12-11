import Button from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-28">
      <p className="font-display text-[clamp(5rem,22vw,9rem)] leading-none font-extrabold text-dusk-line" aria-hidden="true">404</p>
      <h1 className="mt-2 display-md">This page isn’t on the bill</h1>
      <p className="mt-3 text-smoke">The link may be old, or the event may have been removed.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button to="/events">Discover events</Button>
        <Button to="/" variant="secondary">
          Go home
        </Button>
      </div>
    </section>
  );
}

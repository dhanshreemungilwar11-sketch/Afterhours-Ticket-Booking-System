import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import Logo from '../ui/Logo';
import ProgressRail from './ProgressRail';
import VortexCarousel from './VortexCarousel';
import VortexIndex from './VortexIndex';
import VortexPreview from './VortexPreview';
import { buildVortexItems, cardCountForWidth } from './vortexItems';
import { HEX } from './scene/palette';
import { activeIndexFor, progressForIndex, restOnCards } from './scene/ring';
import { supportsWebGL } from './scene/supportsWebGL';

const VortexCanvas = lazy(() => import('./VortexCanvas'));

/** If the 3D chunk fails to load or throws, fall back to the carousel instead of breaking the page. */
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Scroll distance per card, as a share of the screen height. */
const SCROLL_PER_CARD = 38;

function Headline({ isAuthenticated }) {
  return (
    <div className="max-w-xs sm:max-w-sm">
      <h1 className="font-display text-[clamp(2.2rem,4.6vw,4rem)] font-black uppercase leading-[0.88]">
        The City Is Your Playground.
      </h1>
      <div className="mt-5 flex flex-wrap gap-3 sm:mt-6">
        <Button to="/events">Explore events</Button>
        {!isAuthenticated && (
          <Button variant="outline" to="/register" className="lg:hidden">
            Create account
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Landing hero: the four categories as cards on a 3D spiral, travelled through by
 * scrolling. The section is several screens tall; inside it, a full-screen stage
 * stays pinned while the scroll position moves the camera from card to card.
 */
export default function VortexHero() {
  const { isAuthenticated, isAdmin } = useAuth();
  const reduce = useReducedMotion();
  const [count, setCount] = useState(() => cardCountForWidth(window.innerWidth));
  const items = useMemo(() => buildVortexItems(count), [count]);
  const [webgl] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  const use3D = webgl && !failed;
  const fail = useCallback((error) => {
    console.warn('3D vortex unavailable, showing the carousel instead.', error);
    setFailed(true);
  }, []);

  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(-1);
  const [preview, setPreview] = useState(null);
  const [indexOpen, setIndexOpen] = useState(false);

  const sectionRef = useRef(null);
  const sceneRef = useRef(null);
  const labelRef = useRef(null);

  // Wide screens get more cards; follow the breakpoint if the window is resized.
  useEffect(() => {
    const query = window.matchMedia?.('(min-width: 1024px)');
    if (!query) return undefined;
    const update = () => setCount(query.matches ? 12 : 8);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // Scroll through the section drives the scene directly; React only hears when the current card changes.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const applyScroll = useCallback(
    (value) => {
      const progress = restOnCards(value * (items.length - 1));
      sceneRef.current?.setProgress(progress);
      setActive(activeIndexFor(progress, items.length));
    },
    [items.length],
  );
  useMotionValueEvent(scrollYProgress, 'change', applyScroll);

  const onReady = useCallback(() => applyScroll(scrollYProgress.get()), [applyScroll, scrollYProgress]);

  const current = items[Math.min(active, items.length - 1)];
  useEffect(() => {
    sceneRef.current?.setAccent(HEX[current.accent]);
  }, [current]);
  useEffect(() => {
    sceneRef.current?.setDimmed(preview !== null || indexOpen);
  }, [preview, indexOpen]);

  /** Scrolls the page so card `i` is in front. */
  const goTo = useCallback(
    (i) => {
      const section = sectionRef.current;
      if (!section) return;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const travel = section.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + progressForIndex(i, items.length) * travel, behavior: reduce ? 'auto' : 'smooth' });
    },
    [items.length, reduce],
  );

  const dialogs = (
    <>
      <VortexPreview items={items} index={preview} onChange={setPreview} onClose={() => setPreview(null)} />
      <VortexIndex
        open={indexOpen}
        items={items}
        onClose={() => setIndexOpen(false)}
        onPick={(i) => {
          setIndexOpen(false);
          if (use3D) goTo(i);
          setPreview(i);
        }}
      />
    </>
  );

  if (!use3D) {
    return (
      <section id="categories" ref={sectionRef} className="relative overflow-hidden bg-ink" aria-label="Explore by category">
        <div aria-hidden="true" className="vortex-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-5 pb-14 pt-14 lg:pt-20">
          <Headline isAuthenticated={isAuthenticated} />
          <div className="mt-12">
            <VortexCarousel items={items} onOpen={setPreview} />
          </div>
        </div>
        {dialogs}
      </section>
    );
  }

  const number = (n) => String(n).padStart(2, '0');

  return (
    <section
      id="categories"
      ref={sectionRef}
      data-vortex-pinned=""
      className="relative bg-ink"
      style={{ height: `${100 + (items.length - 1) * SCROLL_PER_CARD}svh` }}
      aria-label="Explore by category"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0">
          <SceneBoundary onError={fail}>
            <Suspense fallback={null}>
              <VortexCanvas
                items={items}
                reducedMotion={Boolean(reduce)}
                sceneRef={sceneRef}
                labelRef={labelRef}
                onHover={setHovered}
                onSelect={setPreview}
                onError={fail}
                onReady={onReady}
              />
            </Suspense>
          </SceneBoundary>
        </div>

        {/* Follows the hovered card; moved by the scene, not by React. */}
        <div
          ref={labelRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 rounded-full bg-cream px-4 py-1.5 text-sm font-semibold text-ink opacity-0 shadow-lg transition-opacity duration-200"
        >
          Explore {items[hovered]?.label ?? ''}
        </div>

        <ProgressRail
          items={items}
          active={active}
          onGo={goTo}
          className="absolute right-6 top-1/2 hidden -translate-y-1/2 md:block"
        />

        {/* Overlay. Only the controls take clicks, so the cards underneath stay clickable. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-5 pb-8 pt-5 sm:px-8 sm:pb-10">
          <div className="flex items-start justify-between gap-6">
            <div className="pointer-events-auto">
              <Logo />
              <h1 className="mt-1.5 pl-[46px] font-sans text-sm font-medium tracking-normal text-ink-muted">The City Is Your Playground.</h1>
            </div>
            <nav aria-label="Quick links" className="pointer-events-auto flex items-center gap-2">
              <button type="button" onClick={() => setIndexOpen(true)} className="rounded-full border border-cream/20 bg-ink/40 px-4 py-2 text-sm font-semibold text-cream backdrop-blur-sm transition-colors hover:border-cream">
                Index <sup className="ml-0.5 text-[0.65rem] text-ink-muted">{items.length}</sup>
              </button>
              <Link to="/events" className="hidden rounded-full border border-cream/20 bg-ink/40 px-4 py-2 text-sm font-semibold text-cream backdrop-blur-sm transition-colors hover:border-cream sm:inline-block">
                Discover
              </Link>
              <Link
                to={!isAuthenticated ? '/login' : isAdmin ? '/admin' : '/bookings'}
                className="hidden rounded-full border border-cream/20 bg-ink/40 px-4 py-2 text-sm font-semibold text-cream backdrop-blur-sm transition-colors hover:border-cream sm:inline-block"
              >
                {!isAuthenticated ? 'Sign in' : isAdmin ? 'Admin' : 'My bookings'}
              </Link>
              <Link to="/#organisers" className="hidden rounded-full border border-cream/20 bg-ink/40 px-4 py-2 text-sm font-semibold text-cream backdrop-blur-sm transition-colors hover:border-cream md:inline-block">
                Contact
              </Link>
            </nav>
          </div>

          <motion.div
            key={current.key}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto"
            aria-live="polite"
          >
            <p className="text-sm font-bold tabular-nums text-cream">
              {number(active + 1)} / {number(items.length)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-sm text-ink-muted">
                {current.label} · {current.kinds}
              </p>
              <button
                type="button"
                onClick={() => setPreview(active)}
                aria-label={`Preview ${current.label}`}
                className="rounded-full border border-cream/25 px-3 py-1 text-sm font-semibold text-cream transition-colors hover:border-cream"
              >
                Preview
              </button>
            </div>
            <p className="mt-2 hidden text-sm text-cream/80 sm:block">Scroll to travel · click a card to open</p>
            <h2 className="mt-4 flex items-center gap-3 font-display text-[clamp(2.6rem,7.5vw,6.8rem)] font-extrabold capitalize leading-[0.9] tracking-tight sm:gap-5">
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full sm:size-5"
                style={{ backgroundColor: HEX.orange }}
              />
              {current.line}
            </h2>
          </motion.div>
        </div>
      </div>
      {dialogs}
    </section>
  );
}

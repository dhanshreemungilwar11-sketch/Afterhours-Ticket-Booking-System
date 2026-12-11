import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { LayoutGrid } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';
import ProgressRail from './ProgressRail';
import VortexCarousel from './VortexCarousel';
import VortexIndex from './VortexIndex';
import VortexPreview from './VortexPreview';
import { buildVortexItems, cardCountForWidth } from './vortexItems';
import { HEX, ON_ACCENT } from './scene/palette';
import { activeIndexFor, progressForIndex, restOnCards } from './scene/spiral';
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
    <div className="max-w-xl">
      <h1 className="display-lg text-balance">The City Is Your Playground.</h1>
      <p className="mt-4 hidden max-w-md text-lg text-cream/80 sm:block">
        Music, conferences, sports and theatre. Travel through the city’s nights, then pick your seats.
      </p>
      <div className="mt-5 flex flex-wrap gap-3 sm:mt-6">
        <Button size="lg" to="/events" className="max-sm:h-11 max-sm:px-5">
          Explore events
        </Button>
        {!isAuthenticated && (
          <Button size="lg" variant="outline" to="/register" className="max-sm:h-11 max-sm:px-5">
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
  const { isAuthenticated } = useAuth();
  const reduce = useReducedMotion();
  const [count, setCount] = useState(() => cardCountForWidth(window.innerWidth));
  const items = useMemo(() => buildVortexItems(count), [count]);
  const [webgl] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  const use3D = webgl && !failed;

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
      className="relative -mt-[73px] bg-ink"
      style={{ height: `${100 + (items.length - 1) * SCROLL_PER_CARD}svh` }}
      aria-label="Explore by category"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div aria-hidden="true" className="vortex-glow pointer-events-none absolute inset-0" />

        <div className="absolute inset-0">
          <SceneBoundary onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <VortexCanvas
                items={items}
                reducedMotion={Boolean(reduce)}
                sceneRef={sceneRef}
                labelRef={labelRef}
                onHover={setHovered}
                onSelect={setPreview}
                onError={() => setFailed(true)}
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
          className="absolute right-5 top-1/2 hidden -translate-y-1/2 md:block"
        />

        {/* Overlay. Only the controls take clicks, so the cards underneath stay clickable. */}
        <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-7xl flex-col justify-between px-5 pb-8 pt-24 sm:pb-10 lg:pt-28">
          <div className="pointer-events-auto self-start">
            <Headline isAuthenticated={isAuthenticated} />
          </div>

          <div className="flex items-end justify-between gap-6">
            <motion.div
              key={current.key}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="pointer-events-auto max-w-sm rounded-[18px] bg-ink/70 p-4 backdrop-blur-md sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
              aria-live="polite"
            >
              <p className="font-display text-sm font-bold tabular-nums text-cream/70">
                {number(active + 1)} / {number(items.length)}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <span
                  className="rounded-full px-3 py-1 text-sm font-semibold"
                  style={{ backgroundColor: HEX[current.accent], color: ON_ACCENT[current.accent] }}
                >
                  {current.label}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreview(active)}
                  aria-label={`Preview ${current.label}`}
                >
                  Preview
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIndexOpen(true)}
                  aria-label="All categories"
                  className="px-2 text-cream sm:px-4"
                >
                  <LayoutGrid size={16} aria-hidden="true" />
                  <span className="hidden sm:inline">All categories</span>
                </Button>
              </div>
              <p className="mt-3 font-display text-2xl font-bold sm:text-3xl">{current.line}</p>
            </motion.div>

            <div className="flex shrink-0 flex-col items-end gap-6">
              <p className="hidden text-sm text-cream/60 sm:block">Scroll to travel. Click a card to open it.</p>
            </div>
          </div>
        </div>

      </div>
      {dialogs}
    </section>
  );
}

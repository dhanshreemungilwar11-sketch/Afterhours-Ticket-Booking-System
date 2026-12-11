import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

/** Counts from 0 to `value` once it scrolls into view. Shows the final number straight away with reduced motion. */
export default function CountUp({ value, format = (n) => n.toLocaleString('en-IN'), duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      return undefined;
    }
    if (!inView) return undefined;
    const controls = animate(0, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (n) => setShown(Math.round(n)) });
    return () => controls.stop();
  }, [inView, value, duration, reduce]);

  return (
    <span ref={ref} aria-label={format(value)}>
      <span aria-hidden="true">{format(shown)}</span>
    </span>
  );
}

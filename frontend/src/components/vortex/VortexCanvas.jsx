import { useEffect, useRef } from 'react';
import { VortexScene } from './scene/VortexScene';

/*
  Mounts the Three.js scene in a canvas and keeps it in step with the page:
  resizes with its box, pauses when off screen or when the tab is hidden, and
  frees all GPU memory on unmount. Loaded lazily, so Three.js is only downloaded
  for the landing page.
*/
export default function VortexCanvas({ items, reducedMotion, sceneRef, labelRef, onHover, onSelect, onError, onReady }) {
  const canvasRef = useRef(null);
  const handlers = useRef({ onHover, onSelect, onError });
  handlers.current = { onHover, onSelect, onError };

  useEffect(() => {
    const canvas = canvasRef.current;
    let scene;
    try {
      scene = new VortexScene(canvas, {
        items,
        reducedMotion,
        onHover: (i) => handlers.current.onHover?.(i),
        onSelect: (i) => handlers.current.onSelect?.(i),
        onError: (e) => handlers.current.onError?.(e),
      });
    } catch (error) {
      handlers.current.onError?.(error);
      return undefined;
    }
    sceneRef.current = scene;
    scene.setHoverLabel(labelRef.current);
    onReady?.(scene);

    const box = canvas.parentElement;
    const resize = () => scene.resize(box.clientWidth, box.clientHeight);
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(box);

    let onScreen = true;
    const sync = () => scene.setActive(onScreen && document.visibilityState === 'visible');
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    intersection.observe(box);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', sync);
      scene.dispose();
      if (sceneRef.current === scene) sceneRef.current = null;
    };
    // The scene is rebuilt only when the cards or motion preference change.
  }, [items, reducedMotion]);

  return <canvas ref={canvasRef} className="block size-full touch-pan-y" aria-hidden="true" />;
}

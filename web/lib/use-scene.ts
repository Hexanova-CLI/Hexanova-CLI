import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * One animation loop per scene. It runs only while the scene is on screen and `frame` returns true.
 * `frame` writes transforms straight to the DOM, so React does not render per frame.
 * The scene also gets `data-live` while visible; scenes.css pauses its CSS animations otherwise.
 */
export function useScene(root: RefObject<HTMLElement | null>, frame: (dt: number) => boolean) {
  const latest = useRef(frame);
  const start = useRef(() => {});
  useEffect(() => { latest.current = frame; });

  useEffect(() => {
    const el = root.current!;
    let id = 0, last = 0, visible = false;
    const tick = (now: number) => {
      const dt = Math.min(Math.max(now - last, 0), 50); // A long pause must not become one big jump.
      last = now;
      id = visible && latest.current(dt) ? requestAnimationFrame(tick) : 0;
    };
    start.current = () => {
      if (!visible || id) return;
      last = performance.now();
      id = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      el.toggleAttribute('data-live', visible);
      start.current();
    });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(id); };
  }, [root]);

  return useCallback(() => start.current(), []);
}

/** True once the scene is about to scroll into view: the moment to fetch the rest of its key frames. */
export function useNear(root: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: '400px' });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, [root]);
  return near;
}

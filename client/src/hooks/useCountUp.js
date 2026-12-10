import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 700;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function prefersStill() {
  return typeof window.matchMedia !== 'function' || window.matchMedia(REDUCED_MOTION).matches;
}

function easeOut(t) {
  return 1 - (1 - t) ** 3;
}

export function useCountUp(target) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(0);

  useEffect(() => {
    if (prefersStill() || typeof window.requestAnimationFrame !== 'function') {
      fromRef.current = target;
      return undefined;
    }
    const from = fromRef.current;
    let start = null;
    let frame = window.requestAnimationFrame(function step(now) {
      start ??= now;
      const t = Math.min((now - start) / DURATION_MS, 1);
      setValue(from + (target - from) * easeOut(t));
      if (t < 1) frame = window.requestAnimationFrame(step);
      else fromRef.current = target;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [target]);

  return prefersStill() ? target : value;
}

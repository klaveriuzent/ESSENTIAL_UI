import { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components';

// Height of every example drawn so far, so a page opened again keeps its length while its examples wait.
const heights = new Map();
const GUESS = 220;

/**
 * Draws its content only once it comes near the screen, and keeps it from then on. A page with 40 examples
 * (Chart, Table) opens with the first few; the rest follow while scrolling. Until then a placeholder holds the place.
 *
 * id: remembers the height; height: when it is known beforehand (an iframe).
 */
export default function WhenNear({ id, height, children }) {
  const ref = useRef(null);
  // no IntersectionObserver (tests, very old browsers): draw at once
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (near) return undefined;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && startTransition(() => setNear(true)), { rootMargin: '600px 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!near || !el) return undefined;
    return () => heights.set(id, el.offsetHeight);
  }, [id, near]);

  return (
    <div ref={ref} style={near ? undefined : { height: height ?? heights.get(id) ?? GUESS, overflow: 'hidden' }}>
      {near ? children : <Skeleton title={false} paragraph={{ rows: 3, width: ['80%', '60%', '40%'] }} />}
    </div>
  );
}

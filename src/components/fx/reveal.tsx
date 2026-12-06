'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Fades and lifts its children into view once, when scrolled onto the screen. */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Reduced-motion users get content shown by CSS; browsers without IntersectionObserver show it on the next tick.
    if (typeof IntersectionObserver === 'undefined') { const t = setTimeout(() => setShown(true), 0); return () => clearTimeout(t); }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} data-shown={shown} className={`reveal ${className}`}>{children}</div>;
}

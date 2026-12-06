'use client';
import { useRef, type ReactNode } from 'react';

/** Wrapper whose child is gently pulled toward the pointer. */
export function Magnetic({ children, strength = 0.25, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  function move(e: React.PointerEvent<HTMLSpanElement>) {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * strength}px, ${(e.clientY - (r.top + r.height / 2)) * strength}px)`;
  }
  function leave() { if (ref.current) ref.current.style.transform = ''; }
  return <span ref={ref} onPointerMove={move} onPointerLeave={leave} className={`magnet inline-block ${className}`}>{children}</span>;
}

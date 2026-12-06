/** Layered animated waves along the bottom of the hero. The last layer matches the page background. */
const wave = (amp: number, y: number) => `M0 ${y}${` q100 ${-amp} 200 0 t200 0`.repeat(4)}V120H0z`;

export function HeroWaves() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 overflow-hidden" aria-hidden="true">
      {[
        { amp: 46, y: 62, fill: 'rgba(169,208,255,.18)', dur: '16s', rev: false },
        { amp: 38, y: 74, fill: 'rgba(91,138,236,.28)', dur: '22s', rev: true },
        { amp: 30, y: 88, fill: '#f3f7ff', dur: '30s', rev: false },
      ].map((l, i) => (
        <svg key={i} viewBox="0 0 1600 120" preserveAspectRatio="none" className="hero-wave absolute bottom-0 h-full w-[200%]" style={{ animationDuration: l.dur, animationDirection: l.rev ? 'reverse' : 'normal' }}>
          <path d={wave(l.amp, l.y)} fill={l.fill} />
        </svg>
      ))}
    </div>
  );
}

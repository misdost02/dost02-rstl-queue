/** Decorative animated lab flask with a moving liquid wave and rising bubbles. */
export function LabFlask() {
  return (
    <div className="relative mx-auto w-full max-w-[16rem]" aria-hidden="true">
      <div className="absolute inset-4 -z-10 rounded-full bg-teal-400/25 blur-3xl" />
      <svg viewBox="0 0 200 240" className="float w-full overflow-visible">
        <defs>
          <clipPath id="flask"><path d="M80 14h40v70l55 100c8 15-2 36-20 36H45c-18 0-28-21-20-36l55-100z" /></clipPath>
          <linearGradient id="liq" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5b8aec" /><stop offset="1" stopColor="#0f3a94" /></linearGradient>
        </defs>
        <g clipPath="url(#flask)">
          <rect width="200" height="240" fill="#eef4ff" />
          <g className="liquid">
            <path className="wave" d="M-200 150q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v120h-400z" fill="url(#liq)" opacity=".55" />
            <path className="wave wave-2" d="M-200 156q25 14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v120h-400z" fill="url(#liq)" />
          </g>
          {[[70, 0], [100, 1.4], [125, 0.7], [88, 2.2], [112, 3]].map(([x, d], i) => <circle key={i} className="bubble" cx={x} cy="215" r={3 + (i % 3)} fill="#fff" style={{ animationDelay: `${d}s` }} />)}
        </g>
        <path d="M80 14h40v70l55 100c8 15-2 36-20 36H45c-18 0-28-21-20-36l55-100z" fill="none" stroke="#0f3a94" strokeWidth="5" strokeLinejoin="round" />
        <path d="M72 14h56" stroke="#0f3a94" strokeWidth="7" strokeLinecap="round" />
        <path d="M92 40v40" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      </svg>
    </div>
  );
}

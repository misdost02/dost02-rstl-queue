import { existsSync } from 'node:fs';
import path from 'node:path';

const FILES = ['dost-logo.svg', 'dost-logo.png', 'dost-logo.webp'];
const RATIO = 1480 / 360; // cropped DOST Cagayan Valley lockup (public/dost-logo.png)

/**
 * Renders the DOST Region II (Cagayan Valley) logo from public/dost-logo.(svg|png|webp).
 * The lockup is dark artwork, so it always sits on a white badge to stay legible on any background.
 * If the file is missing, a plain "DOST" monogram is shown.
 */
export function DostLogo({ height = 44, bare = false }: { height?: number; bare?: boolean }) {
  const file = FILES.find((name) => existsSync(path.join(process.cwd(), 'public', name)));
  if (file) {
    const img = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/${file}`} alt="DOST Cagayan Valley, Region II" height={height} style={{ height, width: height * RATIO }} className="block shrink-0 object-contain" />
    );
    if (bare) return img;
    return <span className="inline-flex shrink-0 items-center rounded-2xl bg-white px-3 py-2 shadow-lg shadow-black/20 ring-1 ring-white/60">{img}</span>;
  }
  return <span role="img" aria-label="DOST" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-xs font-black text-teal-800 ring-2 ring-dost-gold">DOST</span>;
}

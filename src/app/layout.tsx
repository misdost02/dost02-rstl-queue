import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'Sample Intake | DOST Region II RSTL',
  description: 'Water, food, Feeds, and plant extract sample intake queue.',
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a href="#main" className="sr-only focus:not-sr-only focus:block focus:p-4">Skip to content</a>{children}</body></html>;
}

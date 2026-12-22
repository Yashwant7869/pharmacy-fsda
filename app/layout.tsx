import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'UP FSDA Pharmacy Compliance', template: '%s · UP FSDA Compliance' },
  description: 'Public compliance pages for pharmacies: drug licence, registered pharmacist and medicine stock.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#2563eb' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}

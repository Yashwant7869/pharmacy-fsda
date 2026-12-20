import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'UP FSDA Pharmacy Compliance Portal',
  description: 'Multi-tenant pharmacy compliance management system for UP Food & Drug Safety Administration',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

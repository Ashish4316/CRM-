import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Xeno CRM — AI-Native Mini CRM for Reaching Shoppers',
  description: 'Unified customer identity, order intelligence, AI-driven segmentation, and campaign orchestration.',
};

import { Providers } from './providers';
import './globals.css';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}

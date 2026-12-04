import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Nupur Invoice Studio',
  description: 'Professional invoice generation for Nupur Bagchi Saha (Sholapith)',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          {children}
          <div className="no-print">
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: { background: '#252525', color: '#F8F4EB', borderRadius: '8px' },
                success: { style: { background: '#17396B', color: '#F8F4EB' } },
                error: { style: { background: '#dc2626', color: '#fff' } },
              }}
            />
          </div>
        </Providers>
      </body>
    </html>
  );
}

'use client';

import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/invoices/new': 'Create Invoice',
  '/invoices': 'All Invoices',
  '/products': 'Product Library',
  '/settings': 'Business Settings',
};

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname();

  const title = Object.entries(pageTitles).find(([key]) => {
    if (key === '/') return pathname === '/';
    return pathname.startsWith(key);
  })?.[1] || 'Nupur Invoice Studio';

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-4 md:px-6 h-16 border-b"
      style={{ background: '#FFFFFF', borderColor: '#E8E0D0' }}
    >
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition"
        >
          <Menu className="w-5 h-5" style={{ color: '#17396B' }} />
        </button>
        <h1 className="text-lg font-semibold" style={{ color: '#17396B' }}>
          {title}
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
          style={{ background: '#C6A15B' }}
        >
          NB
        </div>
      </div>
    </header>
  );
}

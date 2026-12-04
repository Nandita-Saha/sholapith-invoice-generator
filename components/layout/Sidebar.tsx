'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  FilePlus,
  FileText,
  Package,
  Settings,
  LogOut,
  X,
  Feather,
} from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/invoices/new', label: 'Create Invoice', icon: FilePlus },
  { href: '/invoices', label: 'All Invoices', icon: FileText },
  { href: '/products', label: 'Product Library', icon: Package },
  { href: '/settings', label: 'Business Settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/invoices/new') return pathname === '/invoices/new';
    if (href === '/invoices') {
      return pathname === '/invoices' || (pathname.startsWith('/invoices/') && pathname !== '/invoices/new');
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 z-50 flex flex-col transform transition-transform duration-300 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        style={{ background: '#17396B' }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: '#C6A15B' }}
            >
              <Feather className="w-5 h-5 text-white" />
              {/* <Image src="/logo.png" alt="Logo" width={80} height={80} className="rounded-xl object-contain border" style={{ borderColor: '#E8E0D0' }} /> */}
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">Nupur Invoice</p>
              <p className="text-xs" style={{ color: '#C6A15B' }}>Studio</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive(href)
                ? 'text-white'
                : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              style={isActive(href) ? { background: '#C6A15B' } : {}}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-white/10 flex-shrink-0">
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/10 transition-all w-full"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
          <p className="text-center text-xs mt-3" style={{ color: 'rgba(198,161,91,0.6)' }}>
            Nupur Bagchi Saha (Sholapith)
          </p>
        </div>
      </aside>
    </>
  );
}

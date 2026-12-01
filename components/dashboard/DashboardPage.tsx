'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  TrendingUp,
  Wallet,
  AlertCircle,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { formatINR, formatDate, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS } from '@/lib/utils';

interface DashboardData {
  totalInvoices: number;
  totalValue: number;
  totalAdvance: number;
  totalDue: number;
  recentInvoices: Array<{
    _id: string;
    invoiceNumber: string;
    customerName: string;
    invoiceDate: string;
    totalAmount: number;
    paymentStatus: string;
  }>;
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  bgColor,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className="text-2xl font-bold" style={{ color: '#252525' }}>{value}</p>
        </div>
        <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: bgColor }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setData(json.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Welcome */}
      <div
        className="rounded-2xl p-6 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #17396B 0%, #0f2544 100%)' }}
      >
        <div className="relative z-10">
          <p className="text-sm mb-1" style={{ color: '#C6A15B' }}>Welcome back</p>
          <h2 className="text-2xl font-bold mb-1">Nupur Bagchi Saha (Sholapith)</h2>
          <p className="text-sm text-white/70 mb-4">Manage your invoices with ease</p>
          <Link
            href="/invoices/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-90"
            style={{ background: '#C6A15B', color: '#fff' }}
          >
            <Plus className="w-4 h-4" />
            Create New Invoice
          </Link>
        </div>
        {/* Decorative circle */}
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full opacity-10" style={{ background: '#C6A15B' }} />
        <div className="absolute -bottom-6 -right-2 w-24 h-24 rounded-full opacity-5" style={{ background: '#C6A15B' }} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Invoices"
          value={String(data?.totalInvoices ?? 0)}
          icon={FileText}
          color="#17396B"
          bgColor="#EBF0F8"
        />
        <StatCard
          title="Total Value"
          value={formatINR(data?.totalValue ?? 0)}
          icon={TrendingUp}
          color="#C6A15B"
          bgColor="#F8F3E8"
        />
        <StatCard
          title="Advance Received"
          value={formatINR(data?.totalAdvance ?? 0)}
          icon={Wallet}
          color="#16a34a"
          bgColor="#f0fdf4"
        />
        <StatCard
          title="Outstanding Due"
          value={formatINR(data?.totalDue ?? 0)}
          icon={AlertCircle}
          color="#dc2626"
          bgColor="#fef2f2"
        />
      </div>

      {/* Recent Invoices */}
      <div className="bg-white rounded-2xl shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
        <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: '#E8E0D0' }}>
          <h3 className="font-semibold" style={{ color: '#17396B' }}>Recent Invoices</h3>
          <Link
            href="/invoices"
            className="flex items-center gap-1 text-sm font-medium hover:underline"
            style={{ color: '#C6A15B' }}
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {!data?.recentInvoices?.length ? (
          <div className="text-center py-16 text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No invoices yet</p>
            <p className="text-sm">Create your first invoice to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F8F4EB' }}>
                  {['Invoice No.', 'Customer', 'Date', 'Amount', 'Status', ''].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: '#F0EAE0' }}>
                {data.recentInvoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3 font-mono font-semibold text-xs" style={{ color: '#17396B' }}>
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-5 py-3 font-medium text-gray-800">{inv.customerName}</td>
                    <td className="px-5 py-3 text-gray-500">{formatDate(inv.invoiceDate)}</td>
                    <td className="px-5 py-3 font-semibold">{formatINR(inv.totalAmount)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${PAYMENT_STATUS_COLORS[inv.paymentStatus]}`}>
                        {PAYMENT_STATUS_LABELS[inv.paymentStatus]}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/invoices/${inv._id}`}
                        className="text-xs font-medium hover:underline"
                        style={{ color: '#C6A15B' }}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

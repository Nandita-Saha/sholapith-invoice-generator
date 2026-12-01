'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, Pencil, Trash2, Eye, Download, FileText } from 'lucide-react';
import { formatINR, formatDate, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Invoice {
  _id: string;
  invoiceNumber: string;
  customerName: string;
  invoiceDate: string;
  totalAmount: number;
  paymentStatus: string;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);

    const res = await fetch(`/api/invoices?${params}`);
    const json = await res.json();
    if (json.success) setInvoices(json.data);
    setLoading(false);
  }, [search, status, dateFrom, dateTo]);

  useEffect(() => {
    const timer = setTimeout(fetchInvoices, 400);
    return () => clearTimeout(timer);
  }, [fetchInvoices]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        toast.success('Invoice deleted');
        setInvoices(prev => prev.filter(i => i._id !== id));
        setDeleteId(null);
      } else {
        toast.error('Failed to delete');
      }
    } catch {
      toast.error('Something went wrong');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h2 className="text-xl font-bold" style={{ color: '#17396B' }}>Invoice History</h2>
          <p className="text-xs text-gray-500 mt-0.5">Search, review, download, and manage customer invoices</p>
        </div>
        <Link
          href="/invoices/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition shadow-sm hover:opacity-90 active:scale-95 self-start sm:self-auto cursor-pointer"
          style={{ background: '#17396B' }}
        >
          <Plus className="w-4 h-4" /> New Invoice
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border" style={{ borderColor: '#E8E0D0' }}>
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by invoice no. or customer name..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
              style={{ borderColor: '#E8E0D0' }}
            />
          </div>

          {/* Status Dropdown */}
          <div className="w-full sm:w-44 flex-shrink-0">
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition bg-white"
              style={{ borderColor: '#E8E0D0' }}
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>

          {/* Date Range */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap flex-shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-gray-50/70" style={{ borderColor: '#E8E0D0' }}>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="bg-transparent text-xs sm:text-sm focus:outline-none text-gray-700 w-32 cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-gray-50/70" style={{ borderColor: '#E8E0D0' }}>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="bg-transparent text-xs sm:text-sm focus:outline-none text-gray-700 w-32 cursor-pointer"
              />
            </div>
          </div>

          {/* Clear Filters Button */}
          {(search || status || dateFrom || dateTo) && (
            <button
              onClick={() => {
                setSearch('');
                setStatus('');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-xs font-medium text-red-600 hover:underline px-2 py-1 self-center whitespace-nowrap cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden" style={{ borderColor: '#E8E0D0' }}>
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
          </div>
        ) : invoices.length === 0 ? (
          <div className="text-center py-20 px-4 text-gray-400">
            <FileText className="w-14 h-14 mx-auto mb-3 opacity-30" />
            <p className="font-semibold text-gray-700 text-base">No Invoices Found</p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-5">
              {search || status || dateFrom || dateTo
                ? 'No invoices match your selected search criteria or date filters.'
                : 'You have not generated any invoices yet. Create your first handcrafted Sholapith invoice now.'}
            </p>
            <Link
              href="/invoices/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-semibold transition hover:opacity-90"
              style={{ background: '#C6A15B' }}
            >
              <Plus className="w-3.5 h-3.5" /> Create First Invoice
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#17396B', color: 'white' }}>
                  {['Invoice No.', 'Customer', 'Date', 'Amount', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: '#F0EAE0' }}>
                {invoices.map((inv) => (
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
                      <div className="flex items-center gap-2">
                        <Link href={`/invoices/${inv._id}`} className="p-1.5 rounded-lg hover:bg-blue-50 transition" title="View">
                          <Eye className="w-4 h-4" style={{ color: '#17396B' }} />
                        </Link>
                        <Link href={`/invoices/${inv._id}/edit`} className="p-1.5 rounded-lg hover:bg-yellow-50 transition" title="Edit">
                          <Pencil className="w-4 h-4" style={{ color: '#C6A15B' }} />
                        </Link>
                        <button
                          onClick={() => setDeleteId(inv._id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-lg mb-2 text-gray-800">Delete Invoice?</h3>
            <p className="text-sm text-gray-500 mb-6">This action cannot be undone. The invoice number will not be reused.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 rounded-xl border text-sm font-medium transition hover:bg-gray-50"
                style={{ borderColor: '#E8E0D0' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium transition hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

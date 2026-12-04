'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  TrendingUp,
  Wallet,
  AlertCircle,
  Plus,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  Eye,
  Download,
  IndianRupee,
  ArrowUpRight,
  ArrowDownRight,
  Info,
} from 'lucide-react';
import {
  formatINR,
  formatDate,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
} from '@/lib/utils';
import {
  MONTH_NAMES,
  getCurrentBusinessMonthYear,
} from '@/lib/dateUtils';
import MonthlyBarChart, { type MonthlyChartPoint } from './MonthlyBarChart';
import RecordPaymentModal from './RecordPaymentModal';

interface SummaryData {
  month: number;
  year: number;
  totalSales: number;
  invoiceCount: number;
  previousMonthSales: number;
  salesChangePercent: number | null;
  totalIncome: number;
  paymentCount: number;
  previousMonthIncome: number;
  incomeChangePercent: number | null;
  outstandingAmount: number;
  unpaidInvoiceCount: number;
  untrackedHistoricalAdvance: number;
  untrackedHistoricalCount: number;
}

interface RecentInvoiceRow {
  _id: string;
  invoiceNumber: string;
  customerName: string;
  invoiceDate: string;
  totalAmount: number;
  advanceReceived: number;
  remainingDue: number;
  paymentStatus: string;
}

function ComparisonBadge({
  percent,
  previousAmount,
}: {
  percent: number | null;
  previousAmount: number;
}) {
  if (percent === null || previousAmount <= 0) {
    return (
      <span className="inline-flex items-center text-[11px] font-medium text-gray-400">
        No prior month data
      </span>
    );
  }

  const isPositive = percent >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
        isPositive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="w-3 h-3" />
      ) : (
        <ArrowDownRight className="w-3 h-3" />
      )}
      {isPositive ? `+${percent}%` : `${percent}%`} vs prev month
    </span>
  );
}

export default function DashboardPage() {
  const initial = getCurrentBusinessMonthYear();
  const [selectedMonth, setSelectedMonth] = useState<number>(initial.month);
  const [selectedYear, setSelectedYear] = useState<number>(initial.year);

  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [salesSeries, setSalesSeries] = useState<MonthlyChartPoint[]>([]);
  const [incomeSeries, setIncomeSeries] = useState<MonthlyChartPoint[]>([]);
  const [recentInvoices, setRecentInvoices] = useState<RecentInvoiceRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingCharts, setLoadingCharts] = useState(true);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [paymentModalInvoice, setPaymentModalInvoice] =
    useState<RecentInvoiceRow | null>(null);

  const yearOptions = Array.from({ length: 7 }, (_, i) => initial.year - 3 + i);

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/dashboard/summary?month=${selectedMonth}&year=${selectedYear}`
      );
      const json = await res.json();
      if (json.success) {
        setSummary(json.data);
      } else {
        setErrorMsg(json.error || 'Failed to load monthly summary');
      }
    } catch {
      setErrorMsg('Could not reach dashboard summary service');
    } finally {
      setLoadingSummary(false);
    }
  }, [selectedMonth, selectedYear]);

  const fetchCharts = useCallback(async () => {
    setLoadingCharts(true);
    try {
      const [salesRes, incomeRes] = await Promise.all([
        fetch(`/api/dashboard/sales?year=${selectedYear}`).then((r) => r.json()),
        fetch(`/api/dashboard/income?year=${selectedYear}`).then((r) => r.json()),
      ]);

      if (salesRes.success && salesRes.data?.months) {
        setSalesSeries(
          salesRes.data.months.map(
            (m: {
              month: number;
              label: string;
              fullLabel: string;
              totalSales: number;
              invoiceCount: number;
            }) => ({
              month: m.month,
              label: m.label,
              fullLabel: m.fullLabel,
              value: m.totalSales,
              count: m.invoiceCount,
            })
          )
        );
      }

      if (incomeRes.success && incomeRes.data?.months) {
        setIncomeSeries(
          incomeRes.data.months.map(
            (m: {
              month: number;
              label: string;
              fullLabel: string;
              totalIncome: number;
              paymentCount: number;
            }) => ({
              month: m.month,
              label: m.label,
              fullLabel: m.fullLabel,
              value: m.totalIncome,
              count: m.paymentCount,
            })
          )
        );
      }
    } catch {
      // Handled gracefully with empty series
    } finally {
      setLoadingCharts(false);
    }
  }, [selectedYear]);

  const fetchRecentInvoices = useCallback(async (search: string) => {
    setLoadingRecent(true);
    try {
      const params = new URLSearchParams({ limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`/api/dashboard/recent-invoices?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setRecentInvoices(json.data);
      }
    } catch {
      // Handled gracefully
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchCharts();
  }, [fetchCharts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecentInvoices(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchRecentInvoices]);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const refreshAll = () => {
    fetchSummary();
    fetchCharts();
    fetchRecentInvoices(searchQuery);
  };

  const selectedMonthLabel = `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner + Month Selector + Quick Actions */}
      <div
        className="rounded-2xl p-6 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #17396B 0%, #0f2544 100%)' }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold mb-1" style={{ color: '#C6A15B' }}>
              Sales &amp; Income Dashboard
            </p>
            <h2 className="text-2xl font-bold mb-1">Nupur Bagchi Saha (Sholapith)</h2>
            <p className="text-sm text-white/75">
              Showing financial overview for <span className="font-semibold text-white">{selectedMonthLabel}</span>
            </p>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <Link
                href="/invoices/new"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-90 shadow-sm"
                style={{ background: '#C6A15B', color: '#fff' }}
              >
                <Plus className="w-4 h-4" />
                Create Invoice
              </Link>
              <Link
                href="/invoices"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all"
              >
                <FileText className="w-4 h-4" />
                View All Invoices
              </Link>
            </div>
          </div>

          {/* Calendar Month & Year Filter */}
          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3.5 self-start lg:self-auto">
            <div className="flex items-center gap-2 text-xs text-white/80 mb-2 font-medium">
              <Calendar className="w-3.5 h-3.5" style={{ color: '#C6A15B' }} />
              <span>Calendar Month</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-3 py-2 rounded-lg text-sm font-semibold bg-white text-[#252525] focus:outline-none cursor-pointer"
                aria-label="Select Month"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-2 rounded-lg text-sm font-semibold bg-white text-[#252525] focus:outline-none cursor-pointer"
                aria-label="Select Year"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Decorative circles */}
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full opacity-10" style={{ background: '#C6A15B' }} />
        <div className="absolute -bottom-6 -right-2 w-24 h-24 rounded-full opacity-5" style={{ background: '#C6A15B' }} />
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Sales */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                Total Sales
              </p>
              <p className="text-2xl font-bold mt-1 truncate" style={{ color: '#252525' }}>
                {loadingSummary ? '—' : formatINR(summary?.totalSales ?? 0)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#EBF0F8' }}>
              <TrendingUp className="w-5 h-5" style={{ color: '#17396B' }} />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <ComparisonBadge
              percent={summary?.salesChangePercent ?? null}
              previousAmount={summary?.previousMonthSales ?? 0}
            />
          </div>
        </div>

        {/* 2. Total Income Received */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                Income Received
              </p>
              <p className="text-2xl font-bold mt-1 truncate" style={{ color: '#252525' }}>
                {loadingSummary ? '—' : formatINR(summary?.totalIncome ?? 0)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#f0fdf4' }}>
              <Wallet className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <ComparisonBadge
              percent={summary?.incomeChangePercent ?? null}
              previousAmount={summary?.previousMonthIncome ?? 0}
            />
          </div>
        </div>

        {/* 3. Outstanding Amount */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                Outstanding Amount
              </p>
              <p className="text-2xl font-bold mt-1 truncate" style={{ color: '#252525' }}>
                {loadingSummary ? '—' : formatINR(summary?.outstandingAmount ?? 0)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#fef2f2' }}>
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-gray-500">
            Across {summary?.unpaidInvoiceCount ?? 0} unpaid / partial invoice
            {(summary?.unpaidInvoiceCount ?? 0) === 1 ? '' : 's'} (all-time)
          </p>
        </div>

        {/* 4. Invoice Count */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                Invoice Count
              </p>
              <p className="text-2xl font-bold mt-1" style={{ color: '#252525' }}>
                {loadingSummary ? '—' : summary?.invoiceCount ?? 0}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#F8F3E8' }}>
              <FileText className="w-5 h-5" style={{ color: '#C6A15B' }} />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-gray-500">
            Valid invoices in {selectedMonthLabel}
          </p>
        </div>
      </div>

      {/* Transparent Historical Data Notice (only if legacy untracked advances exist) */}
      {summary && summary.untrackedHistoricalAdvance > 0 && (
        <div
          className="rounded-xl px-4 py-3 border flex items-start gap-3 text-xs"
          style={{ background: '#FAF7EE', borderColor: '#E8E0D0', color: '#5c4b2c' }}
        >
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#C6A15B' }} />
          <p>
            <strong>Historical payment note:</strong> {summary.untrackedHistoricalCount} earlier invoice
            {summary.untrackedHistoricalCount === 1 ? '' : 's'} with{' '}
            <strong>{formatINR(summary.untrackedHistoricalAdvance)}</strong> in recorded advances do not have payment
            dates stored. Their sales and outstanding balances are included accurately, while dated income charts reflect
            payments with recorded payment dates.
          </p>
        </div>
      )}

      {/* Sales & Income Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyBarChart
          title={`Monthly Sales (${selectedYear})`}
          subtitle="Total value of valid invoices by invoice date"
          data={salesSeries}
          selectedMonth={selectedMonth}
          year={selectedYear}
          barColor="#17396B"
          highlightColor="#C6A15B"
          countLabel="invoices"
          loading={loadingCharts}
          onSelectMonth={(m) => setSelectedMonth(m)}
        />

        <MonthlyBarChart
          title={`Monthly Income Received (${selectedYear})`}
          subtitle="Actual customer payments received by payment date"
          data={incomeSeries}
          selectedMonth={selectedMonth}
          year={selectedYear}
          barColor="#15803d"
          highlightColor="#C6A15B"
          countLabel="payments"
          loading={loadingCharts}
          onSelectMonth={(m) => setSelectedMonth(m)}
        />
      </div>

      {/* Recent Invoices Table */}
      <div className="bg-white rounded-2xl shadow-sm border" style={{ borderColor: '#E8E0D0' }}>
        <div
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 border-b"
          style={{ borderColor: '#E8E0D0' }}
        >
          <div>
            <h3 className="font-semibold" style={{ color: '#17396B' }}>
              Recent Invoices
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Search by invoice number or customer name, record payments, view, or download PDF
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoice # or customer..."
                className="pl-9 pr-3 py-2 rounded-xl border text-xs sm:text-sm w-56 sm:w-64 focus:outline-none focus:ring-2"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>

            <Link
              href="/invoices"
              className="flex items-center gap-1 text-sm font-medium hover:underline whitespace-nowrap"
              style={{ color: '#C6A15B' }}
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loadingRecent ? (
          <div className="flex items-center justify-center py-14">
            <div
              className="w-7 h-7 border-3 rounded-full animate-spin"
              style={{ borderColor: '#17396B', borderTopColor: 'transparent' }}
            />
          </div>
        ) : recentInvoices.length === 0 ? (
          <div className="text-center py-14 text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No matching invoices found</p>
            <p className="text-sm">
              {searchQuery ? 'Try a different search term' : 'Create your first invoice to get started'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F8F4EB' }}>
                  {[
                    'Invoice No.',
                    'Customer',
                    'Invoice Date',
                    'Total',
                    'Paid',
                    'Remaining Due',
                    'Status',
                    'Actions',
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: '#F0EAE0' }}>
                {recentInvoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-gray-50 transition">
                    <td
                      className="px-4 py-3 font-mono font-semibold text-xs whitespace-nowrap"
                      style={{ color: '#17396B' }}
                    >
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">{inv.customerName}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {formatDate(inv.invoiceDate)}
                    </td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">
                      {formatINR(inv.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-green-700 font-medium whitespace-nowrap">
                      {formatINR(inv.advanceReceived ?? 0)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-red-600 whitespace-nowrap">
                      {formatINR(inv.remainingDue ?? 0)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          PAYMENT_STATUS_COLORS[inv.paymentStatus] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {PAYMENT_STATUS_LABELS[inv.paymentStatus] || inv.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {(inv.remainingDue ?? 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => setPaymentModalInvoice(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-white transition hover:opacity-90 cursor-pointer"
                            style={{ background: '#17396B' }}
                            title="Record Payment"
                          >
                            <IndianRupee className="w-3 h-3" />
                            Pay
                          </button>
                        )}
                        <Link
                          href={`/invoices/${inv._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border hover:bg-gray-50 transition"
                          style={{ borderColor: '#E8E0D0', color: '#17396B' }}
                          title="View Invoice"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Link>
                        <Link
                          href={`/invoices/${inv._id}?download=1`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border hover:bg-amber-50 transition"
                          style={{ borderColor: '#C6A15B', color: '#8c6b2d' }}
                          title="Download Invoice PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {paymentModalInvoice && (
        <RecordPaymentModal
          invoice={paymentModalInvoice}
          onClose={() => setPaymentModalInvoice(null)}
          onSuccess={() => {
            setPaymentModalInvoice(null);
            refreshAll();
          }}
        />
      )}
    </div>
  );
}

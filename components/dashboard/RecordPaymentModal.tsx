'use client';

import { useState } from 'react';
import { X, IndianRupee } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import toast from 'react-hot-toast';

interface RecordPaymentModalProps {
  invoice: {
    _id: string;
    invoiceNumber: string;
    customerName: string;
    totalAmount: number;
    advanceReceived: number;
    remainingDue: number;
  };
  onClose: () => void;
  onSuccess: () => void;
}

function getTodayISTInput(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function RecordPaymentModal({
  invoice,
  onClose,
  onSuccess,
}: RecordPaymentModalProps) {
  const [amount, setAmount] = useState<string>(String(invoice.remainingDue));
  const [paymentDate, setPaymentDate] = useState<string>(getTodayISTInput());
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Cheque' | 'Other'
  >('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Enter a valid payment amount greater than 0');
      return;
    }
    if (numericAmount > invoice.remainingDue + 0.001) {
      toast.error(`Amount cannot exceed remaining due (${formatINR(invoice.remainingDue)})`);
      return;
    }
    if (!paymentDate) {
      toast.error('Payment date is required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: invoice._id,
          amount: numericAmount,
          paymentDate,
          paymentMethod,
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (json.success) {
        toast.success(`Recorded ${formatINR(numericAmount)} for ${invoice.invoiceNumber}`);
        onSuccess();
      } else {
        toast.error(
          typeof json.error === 'string' ? json.error : 'Failed to record payment'
        );
      }
    } catch {
      toast.error('Network error while recording payment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        className="bg-white rounded-2xl shadow-xl border w-full max-w-md overflow-hidden"
        style={{ borderColor: '#E8E0D0' }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between border-b"
          style={{ background: '#F8F4EB', borderColor: '#E8E0D0' }}
        >
          <div>
            <h3 className="font-semibold text-base" style={{ color: '#17396B' }}>
              Record Customer Payment
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {invoice.invoiceNumber} &bull; {invoice.customerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-white/70 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div
            className="grid grid-cols-3 gap-2 p-3 rounded-xl text-xs"
            style={{ background: '#FAF7EE', border: '1px solid #E8E0D0' }}
          >
            <div>
              <p className="text-gray-500">Total</p>
              <p className="font-semibold text-gray-800">{formatINR(invoice.totalAmount)}</p>
            </div>
            <div>
              <p className="text-gray-500">Paid</p>
              <p className="font-semibold text-green-700">{formatINR(invoice.advanceReceived)}</p>
            </div>
            <div>
              <p className="text-gray-500">Due</p>
              <p className="font-bold text-red-600">{formatINR(invoice.remainingDue)}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-gray-700">
                Payment Amount (INR) *
              </label>
              <button
                type="button"
                onClick={() => setAmount(String(invoice.remainingDue))}
                className="text-xs font-medium hover:underline cursor-pointer"
                style={{ color: '#17396B' }}
              >
                Fill Full Due
              </button>
            </div>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={invoice.remainingDue}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Payment Date *
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(
                    e.target.value as
                      | 'Cash'
                      | 'UPI'
                      | 'Bank Transfer'
                      | 'Card'
                      | 'Cheque'
                      | 'Other'
                  )
                }
                className="w-full px-3 py-2 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2"
                style={{ borderColor: '#E8E0D0' }}
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
                <option value="Cheque">Cheque</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Payment Reference (Optional)
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. UPI Ref / Transaction ID"
              className="w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2"
              style={{ borderColor: '#E8E0D0' }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Second installment"
              className="w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2"
              style={{ borderColor: '#E8E0D0' }}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border text-sm font-medium hover:bg-gray-50 transition cursor-pointer"
              style={{ borderColor: '#E8E0D0' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{ background: '#17396B' }}
            >
              {submitting ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InvoiceSchema, type InvoiceFormData } from '@/lib/validations';
import { formatINR, formatDateInput, calculatePaymentStatus, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS } from '@/lib/utils';
import { Plus, Trash2, Eye, Download, Printer, Save, ArrowLeft, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import ProductRow from './ProductRow';
import ProductPickerModal from './ProductPickerModal';

interface Props {
  mode: 'create' | 'edit';
  invoiceId?: string;
}

interface BusinessSettings {
  businessName: string;
  proprietorName: string;
  phone: string;
  address: string;
  logoUrl?: string;
}

export default function InvoiceEditorPage({ mode, invoiceId }: Props) {
  const router = useRouter();
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const today = formatDateInput(new Date());

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<InvoiceFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(InvoiceSchema) as any,
    defaultValues: {
      invoiceDate: today,
      showImages: true,
      advanceReceived: 0,
      lineItems: [{ productName: '', imageUrl: '', hasImage: false, quantity: 1, unitPrice: 0, lineTotal: 0 }],
      notes: "• Handcrafted Sholapith products.\n• Handle with care. Keep away from moisture.\n• For custom orders, please contact us in advance.",
      paymentInstructions: '',
      termsAndConditions: '',
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'lineItems' });
  const lineItems = watch('lineItems');
  const advanceReceived = watch('advanceReceived') || 0;
  const showImages = watch('showImages');

  const subtotal = lineItems?.reduce((sum, item) => {
    return sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  }, 0) || 0;

  const totalAmount = subtotal;
  const safeAdvance = Math.min(Number(advanceReceived) || 0, totalAmount);
  const remainingDue = totalAmount - safeAdvance;
  const paymentStatus = calculatePaymentStatus(totalAmount, safeAdvance);

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(json => {
      if (json.success) setSettings(json.data);
    });
  }, []);

  useEffect(() => {
    if (mode === 'edit' && invoiceId) {
      fetch(`/api/invoices/${invoiceId}`)
        .then(r => r.json())
        .then(json => {
          if (json.success) {
            const inv = json.data;
            reset({
              invoiceDate: formatDateInput(inv.invoiceDate),
              dueDate: inv.dueDate ? formatDateInput(inv.dueDate) : '',
              customerName: inv.customerName,
              customerAddress: inv.customerAddress,
              customerPhone: inv.customerPhone || '',
              lineItems: inv.lineItems.map((item: { productName: string; imageUrl?: string; quantity: number; unitPrice: number; lineTotal: number }) => ({
                productName: item.productName,
                imageUrl: item.imageUrl || '',
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
              })),
              showImages: inv.showImages,
              advanceReceived: inv.advanceReceived,
              notes: inv.notes || '',
              paymentInstructions: inv.paymentInstructions || '',
              termsAndConditions: inv.termsAndConditions || '',
            });
          } else {
            toast.error('Invoice not found');
            router.push('/invoices');
          }
        })
        .catch(() => toast.error('Failed to load invoice'))
        .finally(() => setLoading(false));
    }
  }, [mode, invoiceId, reset, router]);

  const handleSelectProduct = useCallback((product: { name: string; imageUrl?: string; defaultPrice: number }) => {
    append({
      productName: product.name,
      imageUrl: product.imageUrl || '',
      hasImage: Boolean(product.imageUrl),
      quantity: 1,
      unitPrice: product.defaultPrice,
      lineTotal: product.defaultPrice,
    });
    setShowProductPicker(false);
  }, [append]);

  const onSubmit = async (data: InvoiceFormData) => {
    setSaving(true);
    try {
      const lineItems = data.lineItems.map(item => ({
        ...item,
        lineTotal: (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      }));

      const payload = {
        ...data,
        lineItems,
        advanceReceived: Math.min(Number(data.advanceReceived) || 0, totalAmount),
      };

      const url = mode === 'edit' ? `/api/invoices/${invoiceId}` : '/api/invoices';
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        toast.success(mode === 'edit' ? 'Invoice updated!' : 'Invoice created!');
        router.push(`/invoices/${json.data._id}`);
      } else {
        toast.error('Failed to save invoice');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-medium hover:underline"
          style={{ color: '#17396B' }}
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition"
            style={{ borderColor: '#E8E0D0', color: '#17396B', background: previewMode ? '#EBF0F8' : 'white' }}
          >
            <Eye className="w-4 h-4" />
            {previewMode ? 'Edit' : 'Preview'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-4">
        {/* Invoice card */}
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden" style={{ borderColor: '#E8E0D0' }}>
          {/* Business header */}
          <div className="p-6 text-center border-b" style={{ borderColor: '#E8E0D0', background: '#17396B' }}>
            <h2 className="text-xl font-bold text-white">{settings?.businessName || 'Nupur Bagchi Saha (Sholapith)'}</h2>
            {settings?.phone && <p className="text-sm mt-1" style={{ color: '#C6A15B' }}>📞 {settings.phone}</p>}
            {settings?.address && <p className="text-xs mt-1 text-white/70">{settings.address}</p>}
          </div>

          {/* Invoice meta */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-6 border-b" style={{ borderColor: '#E8E0D0' }}>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Invoice Date *</label>
              <input
                type="date"
                {...register('invoiceDate')}
                className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                style={{ borderColor: '#E8E0D0' }}
              />
              {errors.invoiceDate && <p className="text-xs text-red-500 mt-1">{errors.invoiceDate.message}</p>}
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Due Date</label>
              <input
                type="date"
                {...register('dueDate')}
                className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>
          </div>

          {/* Customer info */}
          <div className="p-6 border-b" style={{ borderColor: '#E8E0D0', background: '#FAFAF8' }}>
            <h3 className="text-sm font-semibold uppercase tracking-wide mb-4" style={{ color: '#17396B' }}>Bill To</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-500">Customer Name *</label>
                <input
                  {...register('customerName')}
                  placeholder="Customer full name"
                  className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                  style={{ borderColor: errors.customerName ? '#dc2626' : '#E8E0D0' }}
                />
                {errors.customerName && <p className="text-xs text-red-500 mt-1">{errors.customerName.message}</p>}
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500">Customer Phone (India / US)</label>
                <input
                  {...register('customerPhone')}
                  placeholder="e.g. 9876543562 or +1 234 567 8900"
                  className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                  style={{ borderColor: errors.customerPhone ? '#dc2626' : '#E8E0D0' }}
                />
                {errors.customerPhone && (
                  <p className="text-xs text-red-500 mt-1">{errors.customerPhone.message}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-medium text-gray-500">Customer Address *</label>
                <textarea
                  {...register('customerAddress')}
                  rows={2}
                  placeholder="Full delivery address"
                  className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none resize-none"
                  style={{ borderColor: errors.customerAddress ? '#dc2626' : '#E8E0D0' }}
                />
                {errors.customerAddress && <p className="text-xs text-red-500 mt-1">{errors.customerAddress.message}</p>}
              </div>
            </div>
          </div>

          {/* Product table options */}
          <div className="px-6 pt-5 flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: '#17396B' }}>Products</h3>
              <p className="text-xs text-gray-400 mt-0.5">Attach photos to each product individually if needed</p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-gray-600">
              <input
                type="checkbox"
                {...register('showImages')}
                className="w-4 h-4 rounded"
                style={{ accentColor: '#17396B' }}
              />
              <span>Display Attached Images in Final Invoice</span>
            </label>
          </div>

          {/* Product rows */}
          <div className="px-6 pb-2">
            {errors.lineItems && (
              <p className="text-xs text-red-500 mb-2">{(errors.lineItems as { message?: string }).message}</p>
            )}

            {/* Desktop Table Header */}
            <div
              className="hidden md:grid grid-cols-12 gap-3 text-xs font-semibold uppercase tracking-wide py-2.5 px-3.5 rounded-lg mb-2 text-white"
              style={{ background: '#17396B' }}
            >
              <span className="col-span-1 text-center">Sl. No.</span>
              <span className="col-span-5">Product Name / Image</span>
              <span className="col-span-2 text-center">Qty</span>
              <span className="col-span-2 text-right">Price (Each)</span>
              <span className="col-span-2 text-right">Price (Total)</span>
            </div>

            {fields.map((field, index) => (
              <ProductRow
                key={field.id}
                index={index}
                register={register}
                watch={watch}
                setValue={setValue}
                onRemove={() => remove(index)}
                canRemove={fields.length > 1}
              />
            ))}
          </div>

          {/* Add product buttons */}
          <div className="px-6 pb-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => append({ productName: '', imageUrl: '', hasImage: false, quantity: 1, unitPrice: 0, lineTotal: 0 })}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition hover:bg-gray-50"
              style={{ borderColor: '#C6A15B', color: '#C6A15B' }}
            >
              <Plus className="w-4 h-4" /> Add Product Row
            </button>
            <button
              type="button"
              onClick={() => setShowProductPicker(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition hover:bg-gray-50"
              style={{ borderColor: '#17396B', color: '#17396B' }}
            >
              <Package className="w-4 h-4" /> Pick from Library
            </button>
          </div>

          {/* Totals */}
          <div className="border-t p-6 space-y-3" style={{ borderColor: '#E8E0D0', background: '#FAFAF8' }}>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-medium">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Advance Received</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">₹</span>
                <input
                  type="number"
                  min={0}
                  max={totalAmount}
                  step="0.01"
                  {...register('advanceReceived', { valueAsNumber: true })}
                  className="w-32 px-3 py-1.5 rounded-lg border text-sm text-right focus:outline-none"
                  style={{ borderColor: '#E8E0D0' }}
                />
              </div>
            </div>
            <div className="border-t pt-3 flex justify-between" style={{ borderColor: '#E8E0D0' }}>
              <span className="font-bold text-base" style={{ color: '#17396B' }}>Total Amount</span>
              <span className="font-bold text-base" style={{ color: '#17396B' }}>{formatINR(totalAmount)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-sm text-red-600">Remaining Due</span>
              <span className="font-bold text-lg text-red-600">{formatINR(remainingDue)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Payment Status</span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${PAYMENT_STATUS_COLORS[paymentStatus]}`}>
                {PAYMENT_STATUS_LABELS[paymentStatus]}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="p-6 space-y-4 border-t" style={{ borderColor: '#E8E0D0' }}>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Notes</label>
              <textarea
                {...register('notes')}
                rows={2}
                className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none resize-none"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Payment Instructions</label>
              <textarea
                {...register('paymentInstructions')}
                rows={2}
                placeholder="e.g. Pay via UPI: nupur@upi"
                className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none resize-none"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Terms & Conditions</label>
              <textarea
                {...register('termsAndConditions')}
                rows={2}
                placeholder="e.g. All sales are final. Goods once sold will not be returned."
                className="mt-1 w-full px-3 py-2 rounded-lg border text-sm focus:outline-none resize-none"
                style={{ borderColor: '#E8E0D0' }}
              />
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition hover:opacity-90 disabled:opacity-60"
            style={{ background: '#17396B' }}
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <><Save className="w-4 h-4" /> {mode === 'edit' ? 'Update Invoice' : 'Save Invoice'}</>
            )}
          </button>
        </div>
      </form>

      {showProductPicker && (
        <ProductPickerModal
          onSelect={handleSelectProduct}
          onClose={() => setShowProductPicker(false)}
        />
      )}
    </div>
  );
}

'use client';

import { Trash2, Upload, X, Image as ImageIcon, Check } from 'lucide-react';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

interface Props {
  index: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  watch: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setValue: any;
  onRemove: () => void;
  canRemove: boolean;
}

export default function ProductRow({ index, register, watch, setValue, onRemove, canRemove }: Props) {
  const quantity = watch(`lineItems.${index}.quantity`);
  const unitPrice = watch(`lineItems.${index}.unitPrice`);
  const imageUrl = watch(`lineItems.${index}.imageUrl`);
  const [uploading, setUploading] = useState(false);
  const lineTotal = (Number(quantity) || 0) * (Number(unitPrice) || 0);

  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG and WebP images allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target?.result as string;
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: base64, folder: 'nupur-products' }),
        });
        const json = await res.json();
        if (json.success && json.data?.url) {
          setValue(`lineItems.${index}.imageUrl`, json.data.url);
          setValue(`lineItems.${index}.hasImage`, true);
          toast.success('Product image attached!');
        } else {
          // Resilient fallback: set base64 directly so it never fails!
          setValue(`lineItems.${index}.imageUrl`, base64);
          setValue(`lineItems.${index}.hasImage`, true);
          toast.success('Product image attached!');
        }
      } catch {
        // Direct base64 fallback
        setValue(`lineItems.${index}.imageUrl`, base64);
        setValue(`lineItems.${index}.hasImage`, true);
        toast.success('Product image attached!');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }, [index, setValue]);

  return (
    <div
      className="p-3.5 rounded-xl mb-2.5 border transition-all"
      style={{
        borderColor: '#E8E0D0',
        background: index % 2 === 0 ? '#FCFAF6' : 'white',
      }}
    >
      <div className="grid grid-cols-12 gap-3 items-center">
        {/* Sl. No. */}
        <div className="col-span-1 text-center font-semibold text-sm" style={{ color: '#17396B' }}>
          {index + 1}
        </div>

        {/* Product Name / Image */}
        <div className="col-span-11 md:col-span-5 space-y-2">
          <input
            {...register(`lineItems.${index}.productName`)}
            placeholder="Product name (e.g. Sholapith Chandmala, Topor...)"
            className="w-full px-3 py-2 rounded-lg border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 bg-white"
            style={{ borderColor: '#E5DED0' }}
          />

          {/* Individual Image Option for this specific product */}
          <div className="flex items-center gap-2 flex-wrap">
            {imageUrl ? (
              <div className="flex items-center gap-2 bg-amber-50/80 border border-amber-200 px-2.5 py-1.5 rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Product thumbnail"
                  className="w-9 h-9 rounded object-cover border border-amber-300 bg-[#133863]"
                />
                <span className="text-xs text-amber-900 font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Image Attached
                </span>
                <label className="cursor-pointer text-[11px] text-blue-700 hover:underline ml-1">
                  Change
                  <input
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleImageUpload}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setValue(`lineItems.${index}.imageUrl`, '');
                    setValue(`lineItems.${index}.hasImage`, false);
                  }}
                  className="text-red-500 hover:text-red-700 p-0.5"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer border border-dashed transition hover:bg-amber-50/60" style={{ borderColor: '#C6A15B', color: '#8c6b2d' }}>
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{uploading ? 'Attaching...' : '+ Attach Product Photo (Optional)'}</span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        {/* Qty with Plus / Minus buttons */}
        <div className="col-span-4 md:col-span-2">
          <label className="block md:hidden text-[11px] uppercase font-semibold text-gray-500 mb-1">Qty</label>
          <div className="flex items-center rounded-lg border bg-white overflow-hidden shadow-2xs" style={{ borderColor: '#E5DED0' }}>
            <button
              type="button"
              onClick={() => {
                const current = Number(quantity) || 1;
                if (current > 1) {
                  setValue(`lineItems.${index}.quantity`, current - 1);
                }
              }}
              className="px-2.5 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition active:scale-95 text-xs font-bold select-none cursor-pointer"
              title="Decrease quantity by 1"
            >
              −
            </button>
            <input
              type="number"
              min="1"
              step="1"
              defaultValue={1}
              {...register(`lineItems.${index}.quantity`, {
                valueAsNumber: true,
                min: 1,
              })}
              className="w-full py-2 text-sm text-center font-bold focus:outline-none bg-transparent"
            />
            <button
              type="button"
              onClick={() => {
                const current = Number(quantity) || 1;
                setValue(`lineItems.${index}.quantity`, current + 1);
              }}
              className="px-2.5 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition active:scale-95 text-xs font-bold select-none cursor-pointer"
              title="Increase quantity by 1"
            >
              +
            </button>
          </div>
        </div>

        {/* Price (Each) */}
        <div className="col-span-4 md:col-span-2">
          <label className="block md:hidden text-[11px] uppercase font-semibold text-gray-500 mb-1">Price (Each)</label>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">₹</span>
            <input
              type="number"
              min="0"
              step="0.01"
              {...register(`lineItems.${index}.unitPrice`, { valueAsNumber: true })}
              placeholder="0.00"
              className="w-full pl-6 pr-2.5 py-2 rounded-lg border text-sm text-right font-medium focus:outline-none bg-white"
              style={{ borderColor: '#E5DED0' }}
            />
          </div>
        </div>

        {/* Price (Total) & Delete */}
        <div className="col-span-4 md:col-span-2 flex items-center justify-between gap-2">
          <div className="text-right flex-1">
            <label className="block md:hidden text-[11px] uppercase font-semibold text-gray-500 mb-1">Total</label>
            <span className="text-sm font-bold block" style={{ color: '#17396B' }}>
              ₹{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <button
            type="button"
            onClick={onRemove}
            disabled={!canRemove}
            className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-20 cursor-pointer"
            title="Delete product row"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Pencil, Download, Printer, Trash2, Phone, MapPin, User } from 'lucide-react';
import { formatINR, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface LineItem {
  productName: string;
  imageUrl?: string;
  hasImage?: boolean;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface Invoice {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  customerName: string;
  customerAddress: string;
  customerPhone?: string;
  lineItems: LineItem[];
  showImages: boolean;
  subtotal: number;
  totalAmount: number;
  advanceReceived: number;
  remainingDue: number;
  paymentStatus: string;
  notes?: string;
  paymentInstructions?: string;
  termsAndConditions?: string;
}

interface BusinessSettings {
  businessName: string;
  proprietorName: string;
  phone: string;
  address: string;
  logoUrl?: string;
  email?: string;
}

interface Props {
  invoiceId: string;
}

export default function InvoiceViewPage({ invoiceId }: Props) {
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const autoDownloadTriggered = useRef(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/invoices/${invoiceId}`).then(r => r.json()),
      fetch('/api/settings').then(r => r.json()),
    ]).then(([invJson, settingsJson]) => {
      if (invJson.success && invJson.data) {
        setInvoice(invJson.data);
      } else {
        toast.error('Invoice not found');
        router.push('/invoices');
      }
      if (settingsJson.success && settingsJson.data) {
        setSettings(settingsJson.data);
      }
    }).catch(() => toast.error('Failed to load invoice'))
      .finally(() => setLoading(false));
  }, [invoiceId, router]);

  useEffect(() => {
    if (!loading && invoice && !autoDownloadTriggered.current) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('download') === '1') {
        autoDownloadTriggered.current = true;
        handleDownloadPDF();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, invoice]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current || !invoice) {
      window.print();
      return;
    }

    setDownloadingPdf(true);

    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const canvas = await html2canvas(printRef.current, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FAF7EE',
        logging: false,
        windowWidth: 1024,
        onclone: (clonedDoc, clonedEl) => {
          // Hide scrollbars, toasts, and no-print UI in the cloned document
          const styleTag = clonedDoc.createElement('style');
          styleTag.textContent = `
            * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
            *::-webkit-scrollbar, ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
            .no-print { display: none !important; }
            html, body { overflow: visible !important; height: auto !important; background: #FAF7EE !important; }
          `;
          clonedDoc.head.appendChild(styleTag);

          clonedEl.style.width = '794px';
          clonedEl.style.maxWidth = '794px';
          clonedEl.style.overflow = 'visible';
          clonedEl.style.borderRadius = '0';
          clonedEl.style.boxShadow = 'none';
          clonedEl.style.border = 'none';

          // Convert Tailwind v4 oklab / oklch / color() values to rgba() so html2canvas never fails
          const colorCanvas = clonedDoc.createElement('canvas');
          colorCanvas.width = 1;
          colorCanvas.height = 1;
          const ctx = colorCanvas.getContext('2d', { willReadFrequently: true });

          const unsupportedColorRe = /oklab|oklch|\blab\(|\blch\(|color\(/i;

          const toRgba = (value: string): string => {
            if (!ctx || !value || !unsupportedColorRe.test(value)) {
              return value;
            }
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = 'rgba(0, 0, 0, 0)';
            ctx.fillStyle = value;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
            return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
          };

          const colorProps = [
            'color',
            'backgroundColor',
            'borderTopColor',
            'borderRightColor',
            'borderBottomColor',
            'borderLeftColor',
            'outlineColor',
            'textDecorationColor',
            'webkitTextStrokeColor',
            'fill',
            'stroke',
          ] as const;

          const view = clonedDoc.defaultView;
          if (view) {
            const targets: Array<HTMLElement | SVGElement> = [
              clonedDoc.documentElement,
              clonedDoc.body,
              clonedEl,
              ...Array.from(clonedEl.querySelectorAll<HTMLElement | SVGElement>('*')),
            ];
            for (const el of targets) {
              const computed = view.getComputedStyle(el);
              for (const prop of colorProps) {
                const val = computed[prop];
                if (val && unsupportedColorRe.test(val)) {
                  el.style[prop] = toRgba(val);
                }
              }
              if (computed.boxShadow && unsupportedColorRe.test(computed.boxShadow)) {
                el.style.boxShadow = 'none';
              }
              if (computed.textShadow && unsupportedColorRe.test(computed.textShadow)) {
                el.style.textShadow = 'none';
              }
              if (computed.backgroundImage && unsupportedColorRe.test(computed.backgroundImage)) {
                el.style.backgroundImage = 'none';
              }
            }
          }
        },
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 1) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`${invoice?.invoiceNumber || 'Invoice'}.pdf`);
      toast.success('Invoice PDF downloaded successfully!');
    } catch (err) {
      console.error('PDF generation error:', err);
      toast.error('Could not generate PDF directly, opening print dialog...');
      setTimeout(() => window.print(), 150);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        toast.success('Invoice deleted');
        router.push('/invoices');
      } else {
        toast.error('Failed to delete');
      }
    } catch {
      toast.error('Something went wrong');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  if (!invoice) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-12">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="flex items-center justify-between flex-wrap gap-3 no-print bg-white p-4 rounded-2xl border border-amber-900/10 shadow-xs">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-semibold hover:underline"
          style={{ color: '#17396B' }}
        >
          <ArrowLeft className="w-4 h-4" /> Back to Invoices
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/invoices/${invoiceId}/edit`}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-medium transition hover:bg-gray-50"
            style={{ borderColor: '#E8E0D0', color: '#17396B' }}
          >
            <Pencil className="w-4 h-4 text-amber-600" /> Edit
          </Link>

          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 transition"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>

          {/* <button
            onClick={handleDownloadPDF}
            disabled={downloadingPdf}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-semibold transition hover:bg-amber-50 disabled:opacity-50 cursor-pointer"
            style={{ borderColor: '#C6A15B', color: '#8c6b2d', background: '#FCFAF6' }}
          >
            {downloadingPdf ? (
              <>
                <div className="w-4 h-4 border-2 border-amber-600/40 border-t-amber-600 rounded-full animate-spin" />
                <span>Saving PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </>
            )}
          </button> */}

          {/* Prominent Print Button for A4 Formatted Print */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, #17396B 0%, #10274a 100%)',
              border: '1px solid rgba(198, 161, 91, 0.5)',
            }}
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Print Invoice (A4)</span>
          </button>
        </div>
      </div>

      {/* INVOICE TEMPLATE (Strictly formatted to match Reference Image) */}
      <div
        ref={printRef}
        id="invoice-print"
        className="bg-[#FAF7EE] text-[#252525] rounded-2xl shadow-md border overflow-hidden p-4 sm:p-6 relative print:p-2 print:rounded-none print:shadow-none print:border-none print:bg-white print:overflow-visible"
        style={{
          borderColor: '#E2D9C8',
          fontFamily: 'Poppins, sans-serif',
        }}
      >

        {/* 1. Header Section */}
        <div className="text-center pt-2 pb-4 border-b border-[#E2D9C8]/80">
          {/* Logo Icon */}
          <div className="flex justify-center mb-1">
            <img
              src="/logo.png"
              alt="Logo"
              className="w-10 h-10 object-contain"
            />
          </div>

          {/* Business Name */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-[#13325B] mb-1">
            {settings?.businessName || 'Nupur Bagchi Saha (Sholapith)'}
          </h1>

          {/* Subtitle */}
          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.25em] text-[#3a3a3a] uppercase">
            H A N D C R A F T E D &nbsp; S H O L A P I T H &nbsp; A R T &nbsp; & &nbsp; D E C O R
          </p>

          {/* Details Bar with Center INVOICE Badge */}
          <div className="mt-5 pt-3 grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-3 items-center text-xs">
            {/* Left: Contact */}
            <div className="md:col-span-5 print:col-span-5 text-left md:text-left space-y-1">
              <p className="flex items-center gap-1.5 font-medium text-gray-800">
                <Phone className="w-3.5 h-3.5 text-[#17396B] flex-shrink-0" />
                <span>{settings?.phone || '+91 9775600370'}</span>
              </p>
              <p className="flex items-center gap-1.5 text-gray-600 text-[11px]">
                <MapPin className="w-3.5 h-3.5 text-[#17396B] flex-shrink-0" />
                <span className="truncate print:whitespace-normal">{settings?.address || 'Kolkata, West Bengal – 700005, India'}</span>
              </p>
            </div>

            {/* Center: INVOICE Pill Badge */}
            <div className="md:col-span-2 print:col-span-2 flex items-center justify-center">
              <div className="px-5 print:px-3 py-1.5 rounded-lg border-2 border-[#C6A15B] bg-[#FCFAF6] shadow-2xs whitespace-nowrap">
                <span className="text-xs sm:text-sm print:text-xs font-bold tracking-[0.3em] print:tracking-[0.22em] uppercase text-[#13325B] block text-center">
                  INVOICE
                </span>
              </div>
            </div>

            {/* Right: Invoice No. & Date */}
            <div className="md:col-span-5 print:col-span-5 text-left md:text-right print:text-right space-y-1">
              <p className="font-semibold text-gray-800">
                <span className="text-gray-500 font-normal">Invoice No. : </span>
                <span className="font-mono text-sm font-bold text-[#13325B]">{invoice.invoiceNumber}</span>
              </p>
              <p className="text-gray-600">
                <span className="text-gray-500 font-normal">Date : </span>
                <span className="font-medium text-gray-800">{formatDate(invoice.invoiceDate)}</span>
              </p>
            </div>
          </div>
        </div>

        {/* 2. Customer Information Card */}
        <div className="my-5 p-4 rounded-xl border border-[#E2D9C8] bg-white/70 shadow-2xs space-y-2 text-xs sm:text-sm print:break-inside-avoid">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#17396B] flex-shrink-0" />
            <span className="font-bold text-gray-800 min-w-[120px]">Customer Name :</span>
            <span className="font-semibold text-gray-900 border-b border-gray-300 pb-0.5 flex-1 tracking-wide">
              {invoice.customerName}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#17396B] flex-shrink-0 mt-0.5" />
            <span className="font-bold text-gray-800 min-w-[120px]">Address :</span>
            <span className="text-gray-700 border-b border-gray-300 pb-0.5 flex-1 whitespace-pre-line leading-relaxed">
              {invoice.customerAddress}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="w-4 h-4 text-[#17396B] flex-shrink-0 mt-0.5" />
            <span className="font-bold text-gray-800 min-w-[120px]">Phone:</span>
            <span className="text-gray-700 border-b border-gray-300 pb-0.5 flex-1 whitespace-pre-line leading-relaxed">

              {invoice.customerPhone}
            </span>
          </div>
        </div>

        {/* 3. Product Table (Exact Layout & Column Headers from Reference Image) */}
        <div className="my-5 overflow-hidden print:overflow-visible rounded-xl border border-[#E2D9C8] bg-white shadow-xs">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr style={{ background: '#133863', color: '#FFFFFF' }} className="print:bg-[#133863] print:text-white">
                <th className="py-3 px-3 text-center font-bold tracking-wider w-16 border-r border-[#1e4a7e]">
                  Sl. No.
                </th>
                <th className="py-3 px-4 text-left font-bold tracking-wider border-r border-[#1e4a7e]">
                  Product Name / Image
                </th>
                <th className="py-3 px-3 text-center font-bold tracking-wider w-20 border-r border-[#1e4a7e]">
                  Qty
                </th>
                <th className="py-3 px-4 text-right font-bold tracking-wider w-32 border-r border-[#1e4a7e]">
                  Price (Each)
                </th>
                <th className="py-3 px-4 text-right font-bold tracking-wider w-36">
                  Price (Total)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2D9C8]">
              {invoice.lineItems.map((item, index) => {
                const hasImage = Boolean(item.imageUrl && item.imageUrl.trim());
                return (
                  <tr key={index} className="hover:bg-amber-50/20 transition-colors print:break-inside-avoid">
                    {/* Sl. No. */}
                    <td className="py-3 px-3 text-center font-semibold text-gray-700 border-r border-[#E2D9C8] align-middle">
                      {index + 1}
                    </td>

                    {/* Product Name / Image Cell */}
                    <td className="py-3 px-4 border-r border-[#E2D9C8] align-middle">
                      <div className="flex items-center gap-3">
                        {hasImage && (
                          <div className="w-14 h-14 rounded-lg bg-[#133863] p-1 flex items-center justify-center overflow-hidden flex-shrink-0 border border-amber-400/40 shadow-xs">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="w-full h-full object-cover rounded"
                            />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-gray-900 leading-snug">{item.productName}</p>
                          {/* <p className="text-[11px] text-gray-500 italic mt-0.5">Authentic Sholapith Handcraft</p> */}
                        </div>
                      </div>
                    </td>

                    {/* Qty */}
                    <td className="py-3 px-3 text-center font-medium text-gray-800 border-r border-[#E2D9C8] align-middle">
                      {item.quantity}
                    </td>

                    {/* Price (Each) */}
                    <td className="py-3 px-4 text-right font-medium text-gray-800 border-r border-[#E2D9C8] align-middle whitespace-nowrap">
                      {formatINR(item.unitPrice)}
                    </td>

                    {/* Price (Total) */}
                    <td className="py-3 px-4 text-right font-bold text-[#13325B] align-middle whitespace-nowrap">
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 4. Bottom Section: Notes on Left & Financial Summary Card on Right */}
        <div className="my-6 grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-6 items-start print:break-inside-avoid">
          {/* Left: Notes & Care Instructions */}
          <div className="md:col-span-7 print:col-span-7 space-y-2 text-xs sm:text-sm text-gray-700 pr-2">
            <h4 className="font-bold text-[#13325B] tracking-wide italic text-sm">
              Notes :
            </h4>
            <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside leading-relaxed">
              <li>Handcrafted Sholapith products.</li>
              <li>Handle with care. Keep away from moisture.</li>
              <li>For custom orders, please contact us in advance.</li>
              {/* {invoice.notes && invoice.notes !== "Thank you for supporting handcrafted Indian art." && (
                <li className="font-medium text-gray-800">{invoice.notes}</li>
              )} */}
            </ul>

            {invoice.paymentInstructions && (
              <div className="pt-2 text-xs text-gray-600">
                <span className="font-semibold text-gray-800">Payment: </span>
                <span>{invoice.paymentInstructions}</span>
              </div>
            )}
          </div>

          {/* Right: Summary Box (Matching Reference Image 2) */}
          <div className="md:col-span-5 print:col-span-5 rounded-xl border border-[#E2D9C8] overflow-hidden shadow-xs bg-white text-xs sm:text-sm">
            {/* Total Amount */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E2D9C8]">
              <span className="font-semibold text-gray-700">Total Amount</span>
              <span className="font-bold text-gray-900 text-sm">{formatINR(invoice.totalAmount)}</span>
            </div>

            {/* Advance Received */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E2D9C8] bg-[#F4EDE0]">
              <span className="font-semibold text-gray-800">Advance Received</span>
              <span className="font-bold text-gray-900 text-sm">{formatINR(invoice.advanceReceived)}</span>
            </div>

            {/* Due Amount (Royal Blue with White Bold Text) */}
            <div
              className="flex items-center justify-between px-4 py-3 text-white"
              style={{ background: '#133863' }}
            >
              <span className="font-bold tracking-wide uppercase text-xs">Due Amount</span>
              <span className="font-extrabold text-base tracking-tight">{formatINR(invoice.remainingDue)}</span>
            </div>
          </div>
        </div>

        {/* 5. Footer Motif & Thank-You */}
        <div className="pt-6 mt-4 border-t border-[#E2D9C8]/80 text-center">

          <p className="italic text-xs sm:text-sm font-medium text-gray-800 tracking-wide">
            Thank You for Supporting Indian Handicrafts
          </p>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 no-print">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-lg mb-2 text-gray-800">Delete Invoice?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Invoice <strong>{invoice.invoiceNumber}</strong> will be permanently deleted. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 rounded-xl border text-sm font-medium transition hover:bg-gray-50"
                style={{ borderColor: '#E8E0D0' }}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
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

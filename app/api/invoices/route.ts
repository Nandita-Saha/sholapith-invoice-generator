import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import { getNextInvoiceNumber } from '@/models/InvoiceCounter';
import { requireAuth } from '@/lib/session';
import { InvoiceSchema } from '@/lib/validations';
import { calculatePaymentStatus } from '@/lib/utils';
import { getLocalInvoices, saveLocalInvoice } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const dateFrom = searchParams.get('dateFrom') || '';
  const dateTo = searchParams.get('dateTo') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');

  try {
    await connectDB();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = {};

    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) query.paymentStatus = status;
    if (dateFrom || dateTo) {
      query.invoiceDate = {};
      if (dateFrom) query.invoiceDate.$gte = new Date(dateFrom);
      if (dateTo) query.invoiceDate.$lte = new Date(dateTo);
    }

    const total = await Invoice.countDocuments(query);
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({
      success: true,
      data: invoices,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.warn('MongoDB fetch error, falling back to local store:', error);
    // Fallback to local store
    const localInvoices = await getLocalInvoices({ search, status, dateFrom, dateTo });
    return NextResponse.json({
      success: true,
      data: localInvoices,
      pagination: {
        total: localInvoices.length,
        page: 1,
        limit,
        pages: Math.ceil(localInvoices.length / limit) || 1,
      },
    });
  }
}

export async function POST(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await req.json();
    const validated = InvoiceSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: validated.error.flatten() },
        { status: 400 }
      );
    }

    const data = validated.data;
    const lineItems = data.lineItems.map((item) => ({
      ...item,
      lineTotal: item.quantity * item.unitPrice,
    }));

    const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const totalAmount = subtotal;
    const advance = Math.min(data.advanceReceived, totalAmount);
    const remainingDue = totalAmount - advance;
    const paymentStatus = calculatePaymentStatus(totalAmount, advance);

    // Try MongoDB first
    try {
      await connectDB();
      const invoiceNumber = await getNextInvoiceNumber();

      const invoice = await Invoice.create({
        invoiceNumber,
        invoiceDate: new Date(data.invoiceDate),
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        customerName: data.customerName,
        customerAddress: data.customerAddress,
        customerPhone: data.customerPhone,
        lineItems,
        showImages: data.showImages,
        subtotal,
        totalAmount,
        advanceReceived: advance,
        remainingDue,
        paymentStatus,
        notes: data.notes,
        paymentInstructions: data.paymentInstructions,
        termsAndConditions: data.termsAndConditions,
      });

      return NextResponse.json({ success: true, data: invoice }, { status: 201 });
    } catch (dbError) {
      console.warn('MongoDB unavailable, saving invoice locally:', dbError);
      // Resilient local fallback
      const localInvoice = await saveLocalInvoice({
        invoiceDate: data.invoiceDate,
        dueDate: data.dueDate,
        customerName: data.customerName,
        customerAddress: data.customerAddress,
        customerPhone: data.customerPhone,
        lineItems,
        showImages: data.showImages,
        subtotal,
        totalAmount,
        advanceReceived: advance,
        remainingDue,
        paymentStatus,
        notes: data.notes,
        paymentInstructions: data.paymentInstructions,
        termsAndConditions: data.termsAndConditions,
      });

      return NextResponse.json({ success: true, data: localInvoice }, { status: 201 });
    }
  } catch (error) {
    console.error('POST /api/invoices error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create invoice' }, { status: 500 });
  }
}

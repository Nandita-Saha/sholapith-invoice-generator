import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import { requireAuth } from '@/lib/session';
import { InvoiceSchema } from '@/lib/validations';
import { calculatePaymentStatus } from '@/lib/utils';
import { getLocalInvoiceById, updateLocalInvoice, deleteLocalInvoice } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { id } = await params;

  try {
    await connectDB();
    const invoice = await Invoice.findById(id);
    if (invoice) return NextResponse.json({ success: true, data: invoice });
  } catch {
    // Try local
  }

  const localInv = await getLocalInvoiceById(id);
  if (!localInv) {
    return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: localInv });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { id } = await params;
  const body = await req.json();
  const validated = InvoiceSchema.safeParse(body);

  if (!validated.success) {
    return NextResponse.json({ success: false, error: validated.error.flatten() }, { status: 400 });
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

  try {
    await connectDB();
    const invoice = await Invoice.findByIdAndUpdate(
      id,
      {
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
      },
      { new: true }
    );

    if (invoice) return NextResponse.json({ success: true, data: invoice });
  } catch {
    // Try local
  }

  const updatedLocal = await updateLocalInvoice(id, {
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

  if (!updatedLocal) {
    return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: updatedLocal });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { id } = await params;

  try {
    await connectDB();
    const invoice = await Invoice.findByIdAndDelete(id);
    if (invoice) return NextResponse.json({ success: true, message: 'Invoice deleted' });
  } catch {
    // Try local
  }

  const deleted = await deleteLocalInvoice(id);
  if (!deleted) {
    return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, message: 'Invoice deleted' });
}

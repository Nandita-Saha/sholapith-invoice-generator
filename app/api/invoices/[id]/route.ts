import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import Payment from '@/models/Payment';
import { requireAuth } from '@/lib/session';
import { InvoiceSchema } from '@/lib/validations';
import { calculatePaymentStatus } from '@/lib/utils';
import { parseBusinessDate } from '@/lib/dateUtils';
import {
  getLocalInvoiceById,
  updateLocalInvoice,
  deleteLocalInvoice,
} from '@/lib/localStore';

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
    const existingInvoice = await Invoice.findById(id);
    if (!existingInvoice) {
      return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
    }

    const parsedInvoiceDate = parseBusinessDate(data.invoiceDate);
    const isCancelled = data.isCancelled ?? existingInvoice.isCancelled ?? false;

    const invoice = await Invoice.findByIdAndUpdate(
      id,
      {
        invoiceDate: parsedInvoiceDate,
        dueDate: data.dueDate ? parseBusinessDate(data.dueDate) : undefined,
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
        isCancelled,
      },
      { new: true }
    );

    if (invoice) {
      // Keep linked Payment records consistent without inventing historical dates
      const linkedPayments = await Payment.find({ invoiceId: invoice._id, isCancelled: false });

      if (isCancelled) {
        await Payment.updateMany({ invoiceId: invoice._id }, { $set: { isCancelled: true } });
      } else {
        if (linkedPayments.length > 0 && data.customerName !== existingInvoice.customerName) {
          await Payment.updateMany(
            { invoiceId: invoice._id },
            { $set: { customerName: data.customerName } }
          );
        }

        if (linkedPayments.length === 1 && linkedPayments[0].isInitialAdvance) {
          if (advance <= 0) {
            await Payment.findByIdAndUpdate(linkedPayments[0]._id, { isCancelled: true });
          } else {
            await Payment.findByIdAndUpdate(linkedPayments[0]._id, {
              amount: advance,
              paymentDate: parsedInvoiceDate,
              customerName: data.customerName,
            });
          }
        } else if (linkedPayments.length === 0) {
          // Historical invoice without prior Payment records: only record net-new advance delta on today's date
          const delta = advance - (existingInvoice.advanceReceived || 0);
          if (delta > 0.001) {
            await Payment.create({
              invoiceId: invoice._id,
              invoiceNumber: invoice.invoiceNumber,
              customerName: invoice.customerName,
              amount: delta,
              paymentDate: new Date(),
              paymentMethod: 'Other',
              notes: 'Payment adjustment recorded on invoice edit',
              isInitialAdvance: false,
              isCancelled: false,
            });
          }
        } else {
          // Multiple payments already exist; only record positive delta if owner increased paid amount via edit
          const currentSum = linkedPayments.reduce((s, p) => s + p.amount, 0);
          const delta = advance - currentSum;
          if (delta > 0.001) {
            await Payment.create({
              invoiceId: invoice._id,
              invoiceNumber: invoice.invoiceNumber,
              customerName: invoice.customerName,
              amount: delta,
              paymentDate: new Date(),
              paymentMethod: 'Other',
              notes: 'Additional payment recorded on invoice edit',
              isInitialAdvance: false,
              isCancelled: false,
            });
          }
        }
      }

      return NextResponse.json({ success: true, data: invoice });
    }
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
    isCancelled: data.isCancelled,
  });

  if (!updatedLocal) {
    return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: updatedLocal });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { id } = await params;
  const body = await req.json();

  if (typeof body.isCancelled !== 'boolean') {
    return NextResponse.json({ success: false, error: 'isCancelled boolean is required' }, { status: 400 });
  }

  try {
    await connectDB();
    const invoice = await Invoice.findByIdAndUpdate(
      id,
      { isCancelled: body.isCancelled },
      { new: true }
    );
    if (invoice) {
      await Payment.updateMany(
        { invoiceId: invoice._id },
        { $set: { isCancelled: body.isCancelled } }
      );
      return NextResponse.json({ success: true, data: invoice });
    }
  } catch {
    // Try local
  }

  const updatedLocal = await updateLocalInvoice(id, { isCancelled: body.isCancelled });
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
    if (invoice) {
      await Payment.deleteMany({ invoiceId: id });
      return NextResponse.json({ success: true, message: 'Invoice deleted' });
    }
  } catch {
    // Try local
  }

  const deleted = await deleteLocalInvoice(id);
  if (!deleted) {
    return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, message: 'Invoice deleted' });
}

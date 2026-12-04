import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import Payment from '@/models/Payment';
import { requireAuth } from '@/lib/session';
import { PaymentSchema } from '@/lib/validations';
import { calculatePaymentStatus } from '@/lib/utils';
import { parseBusinessDate } from '@/lib/dateUtils';
import {
  getLocalInvoiceById,
  getLocalPayments,
  saveLocalPayment,
  updateLocalInvoice,
} from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const invoiceId = searchParams.get('invoiceId') || undefined;

  try {
    await connectDB();
    const query: Record<string, unknown> = { isCancelled: { $ne: true } };
    if (invoiceId) query.invoiceId = invoiceId;

    const payments = await Payment.find(query).sort({ paymentDate: -1, createdAt: -1 });
    return NextResponse.json({ success: true, data: payments });
  } catch {
    const localPayments = await getLocalPayments(invoiceId);
    return NextResponse.json({ success: true, data: localPayments });
  }
}

export async function POST(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await req.json();
    const validated = PaymentSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: validated.error.flatten() },
        { status: 400 }
      );
    }

    const { invoiceId, amount, paymentDate, paymentMethod, reference, notes } = validated.data;
    const parsedDate = parseBusinessDate(paymentDate);
    const trimmedRef = reference?.trim() || undefined;

    try {
      await connectDB();
      const invoice = await Invoice.findById(invoiceId);
      if (!invoice) {
        return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
      }
      if (invoice.isCancelled) {
        return NextResponse.json(
          { success: false, error: 'Cannot record payment for a cancelled invoice' },
          { status: 400 }
        );
      }

      if (amount > invoice.remainingDue + 0.001) {
        return NextResponse.json(
          {
            success: false,
            error: `Payment amount exceeds remaining due (${invoice.remainingDue.toFixed(2)})`,
          },
          { status: 400 }
        );
      }

      if (trimmedRef) {
        const existingRef = await Payment.findOne({
          invoiceId: invoice._id,
          reference: trimmedRef,
          isCancelled: false,
        });
        if (existingRef) {
          return NextResponse.json(
            { success: false, error: 'A payment with this reference already exists for this invoice' },
            { status: 409 }
          );
        }
      }

      const existingPayments = await Payment.find({
        invoiceId: invoice._id,
        isCancelled: false,
      });

      const payment = await Payment.create({
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber,
        customerName: invoice.customerName,
        amount,
        paymentDate: parsedDate,
        paymentMethod,
        reference: trimmedRef,
        notes: notes?.trim() || undefined,
        isInitialAdvance: false,
        isCancelled: false,
      });

      // Preserve any historical advance if this invoice had advanceReceived before Payment collection existed
      const totalPaidFromRecords = existingPayments.reduce((sum, p) => sum + p.amount, 0) + amount;
      const newAdvanceReceived =
        existingPayments.length === 0 && (invoice.advanceReceived || 0) > 0
          ? Math.min(invoice.totalAmount, (invoice.advanceReceived || 0) + amount)
          : Math.min(invoice.totalAmount, totalPaidFromRecords);

      const newRemainingDue = Math.max(0, invoice.totalAmount - newAdvanceReceived);
      const newStatus = calculatePaymentStatus(invoice.totalAmount, newAdvanceReceived);

      const updatedInvoice = await Invoice.findByIdAndUpdate(
        invoice._id,
        {
          advanceReceived: newAdvanceReceived,
          remainingDue: newRemainingDue,
          paymentStatus: newStatus,
        },
        { new: true }
      );

      return NextResponse.json(
        { success: true, data: { payment, invoice: updatedInvoice } },
        { status: 201 }
      );
    } catch (dbErr) {
      // Check for duplicate key error from MongoDB
      if (dbErr && typeof dbErr === 'object' && 'code' in dbErr && (dbErr as { code: number }).code === 11000) {
        return NextResponse.json(
          { success: false, error: 'Duplicate payment reference for this invoice' },
          { status: 409 }
        );
      }

      // Local store fallback
      const localInv = await getLocalInvoiceById(invoiceId);
      if (!localInv) {
        return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
      }
      if (localInv.isCancelled) {
        return NextResponse.json(
          { success: false, error: 'Cannot record payment for a cancelled invoice' },
          { status: 400 }
        );
      }
      if (amount > localInv.remainingDue + 0.001) {
        return NextResponse.json(
          { success: false, error: 'Payment amount exceeds remaining due' },
          { status: 400 }
        );
      }

      const payment = await saveLocalPayment({
        invoiceId: localInv._id,
        invoiceNumber: localInv.invoiceNumber,
        customerName: localInv.customerName,
        amount,
        paymentDate: parsedDate.toISOString(),
        paymentMethod,
        reference: trimmedRef,
        notes: notes?.trim() || undefined,
        isInitialAdvance: false,
        isCancelled: false,
      });

      const newPaid = Math.min(localInv.totalAmount, (localInv.advanceReceived || 0) + amount);
      const newDue = Math.max(0, localInv.totalAmount - newPaid);
      const updatedInvoice = await updateLocalInvoice(localInv._id, {
        advanceReceived: newPaid,
        remainingDue: newDue,
        paymentStatus: calculatePaymentStatus(localInv.totalAmount, newPaid),
      });

      return NextResponse.json(
        { success: true, data: { payment, invoice: updatedInvoice } },
        { status: 201 }
      );
    }
  } catch (error) {
    console.error('POST /api/payments error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record payment' }, { status: 500 });
  }
}

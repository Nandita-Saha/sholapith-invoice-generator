import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import { requireAuth } from '@/lib/session';
import { getLocalInvoices } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get('search') || '').trim();
  const limitParam = Number(searchParams.get('limit') || '10');
  const limit = Number.isInteger(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 10;

  try {
    await connectDB();

    const query: Record<string, unknown> = { isCancelled: { $ne: true } };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { invoiceNumber: { $regex: escaped, $options: 'i' } },
        { customerName: { $regex: escaped, $options: 'i' } },
      ];
    }

    const invoices = await Invoice.find(query)
      .sort({ invoiceDate: -1, createdAt: -1 })
      .limit(limit)
      .select(
        'invoiceNumber customerName invoiceDate totalAmount advanceReceived remainingDue paymentStatus createdAt'
      );

    return NextResponse.json({
      success: true,
      data: invoices,
    });
  } catch (error) {
    console.warn('MongoDB recent-invoices error, falling back to local store:', error);
    const localInvoices = (await getLocalInvoices({ search }))
      .filter((inv) => !inv.isCancelled)
      .slice(0, limit);

    return NextResponse.json({
      success: true,
      data: localInvoices,
    });
  }
}

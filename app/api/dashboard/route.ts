import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import { requireAuth } from '@/lib/session';
import { getLocalInvoices } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    await connectDB();

    const [totalInvoices, aggregateResult, recentInvoices] = await Promise.all([
      Invoice.countDocuments({}),
      Invoice.aggregate([
        {
          $group: {
            _id: null,
            totalValue: { $sum: '$totalAmount' },
            totalAdvance: { $sum: '$advanceReceived' },
            totalDue: { $sum: '$remainingDue' },
          },
        },
      ]),
      Invoice.find({}).sort({ createdAt: -1 }).limit(5).select(
        'invoiceNumber customerName invoiceDate totalAmount paymentStatus createdAt'
      ),
    ]);

    const stats = aggregateResult[0] || {
      totalValue: 0,
      totalAdvance: 0,
      totalDue: 0,
    };

    return NextResponse.json({
      success: true,
      data: {
        totalInvoices,
        totalValue: stats.totalValue,
        totalAdvance: stats.totalAdvance,
        totalDue: stats.totalDue,
        recentInvoices,
      },
    });
  } catch (error) {
    console.warn('MongoDB error, calculating stats from local store:', error);
    const invoices = await getLocalInvoices();
    const totalInvoices = invoices.length;
    const totalValue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
    const totalAdvance = invoices.reduce((sum, inv) => sum + (inv.advanceReceived || 0), 0);
    const totalDue = invoices.reduce((sum, inv) => sum + (inv.remainingDue || 0), 0);
    const recentInvoices = invoices.slice(0, 5);

    return NextResponse.json({
      success: true,
      data: {
        totalInvoices,
        totalValue,
        totalAdvance,
        totalDue,
        recentInvoices,
      },
    });
  }
}

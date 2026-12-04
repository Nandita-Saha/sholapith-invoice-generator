import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import Payment from '@/models/Payment';
import { requireAuth } from '@/lib/session';
import { getBusinessMonthBounds, parseMonthYearParams } from '@/lib/dateUtils';
import { getLocalInvoices, getLocalPayments } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

function computePercentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const parsed = parseMonthYearParams(searchParams.get('month'), searchParams.get('year'));
  if (!parsed.valid) {
    return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  }

  const { month, year } = parsed;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;

  const currentBounds = getBusinessMonthBounds(year, month);
  const prevBounds = getBusinessMonthBounds(prevYear, prevMonth);

  try {
    await connectDB();

    const [
      salesAgg,
      prevSalesAgg,
      incomeAgg,
      prevIncomeAgg,
      outstandingAgg,
      untrackedAgg,
    ] = await Promise.all([
      Invoice.aggregate([
        {
          $match: {
            isCancelled: { $ne: true },
            invoiceDate: { $gte: currentBounds.start, $lt: currentBounds.end },
          },
        },
        {
          $group: {
            _id: null,
            totalSales: { $sum: '$totalAmount' },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
      Invoice.aggregate([
        {
          $match: {
            isCancelled: { $ne: true },
            invoiceDate: { $gte: prevBounds.start, $lt: prevBounds.end },
          },
        },
        {
          $group: {
            _id: null,
            totalSales: { $sum: '$totalAmount' },
          },
        },
      ]),
      Payment.aggregate([
        {
          $match: {
            isCancelled: { $ne: true },
            paymentDate: { $gte: currentBounds.start, $lt: currentBounds.end },
          },
        },
        {
          $group: {
            _id: null,
            totalIncome: { $sum: '$amount' },
            paymentCount: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        {
          $match: {
            isCancelled: { $ne: true },
            paymentDate: { $gte: prevBounds.start, $lt: prevBounds.end },
          },
        },
        {
          $group: {
            _id: null,
            totalIncome: { $sum: '$amount' },
          },
        },
      ]),
      Invoice.aggregate([
        {
          $match: {
            isCancelled: { $ne: true },
            remainingDue: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: null,
            totalOutstanding: { $sum: '$remainingDue' },
            unpaidInvoiceCount: { $sum: 1 },
          },
        },
      ]),
      Invoice.aggregate([
        {
          $match: {
            isCancelled: { $ne: true },
            advanceReceived: { $gt: 0 },
          },
        },
        {
          $lookup: {
            from: 'payments',
            let: { invId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$invoiceId', '$$invId'] },
                      { $ne: ['$isCancelled', true] },
                    ],
                  },
                },
              },
            ],
            as: 'linkedPayments',
          },
        },
        {
          $match: {
            'linkedPayments.0': { $exists: false },
          },
        },
        {
          $group: {
            _id: null,
            untrackedAdvance: { $sum: '$advanceReceived' },
            untrackedCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalSales = salesAgg[0]?.totalSales ?? 0;
    const invoiceCount = salesAgg[0]?.invoiceCount ?? 0;
    const prevSales = prevSalesAgg[0]?.totalSales ?? 0;

    const totalIncome = incomeAgg[0]?.totalIncome ?? 0;
    const paymentCount = incomeAgg[0]?.paymentCount ?? 0;
    const prevIncome = prevIncomeAgg[0]?.totalIncome ?? 0;

    const outstandingAmount = outstandingAgg[0]?.totalOutstanding ?? 0;
    const unpaidInvoiceCount = outstandingAgg[0]?.unpaidInvoiceCount ?? 0;

    const untrackedHistoricalAdvance = untrackedAgg[0]?.untrackedAdvance ?? 0;
    const untrackedHistoricalCount = untrackedAgg[0]?.untrackedCount ?? 0;

    return NextResponse.json({
      success: true,
      data: {
        month,
        year,
        totalSales,
        invoiceCount,
        previousMonthSales: prevSales,
        salesChangePercent: computePercentChange(totalSales, prevSales),
        totalIncome,
        paymentCount,
        previousMonthIncome: prevIncome,
        incomeChangePercent: computePercentChange(totalIncome, prevIncome),
        outstandingAmount,
        unpaidInvoiceCount,
        untrackedHistoricalAdvance,
        untrackedHistoricalCount,
      },
    });
  } catch (error) {
    console.warn('MongoDB summary error, falling back to local store:', error);
    const [invoices, payments] = await Promise.all([getLocalInvoices(), getLocalPayments()]);
    const validInvoices = invoices.filter((inv) => !inv.isCancelled);

    const inRange = (dateStr: string, bounds: { start: Date; end: Date }) => {
      const t = new Date(dateStr).getTime();
      return t >= bounds.start.getTime() && t < bounds.end.getTime();
    };

    const currentInvoices = validInvoices.filter((inv) => inRange(inv.invoiceDate, currentBounds));
    const prevInvoices = validInvoices.filter((inv) => inRange(inv.invoiceDate, prevBounds));

    const totalSales = currentInvoices.reduce((s, inv) => s + (inv.totalAmount || 0), 0);
    const invoiceCount = currentInvoices.length;
    const prevSales = prevInvoices.reduce((s, inv) => s + (inv.totalAmount || 0), 0);

    const currentPayments = payments.filter((p) => inRange(p.paymentDate, currentBounds));
    const prevPayments = payments.filter((p) => inRange(p.paymentDate, prevBounds));

    const totalIncome = currentPayments.reduce((s, p) => s + (p.amount || 0), 0);
    const paymentCount = currentPayments.length;
    const prevIncome = prevPayments.reduce((s, p) => s + (p.amount || 0), 0);

    const unpaid = validInvoices.filter((inv) => (inv.remainingDue || 0) > 0);
    const outstandingAmount = unpaid.reduce((s, inv) => s + (inv.remainingDue || 0), 0);

    const paidInvoiceIds = new Set(payments.map((p) => p.invoiceId));
    const untracked = validInvoices.filter(
      (inv) => (inv.advanceReceived || 0) > 0 && !paidInvoiceIds.has(inv._id)
    );

    return NextResponse.json({
      success: true,
      data: {
        month,
        year,
        totalSales,
        invoiceCount,
        previousMonthSales: prevSales,
        salesChangePercent: computePercentChange(totalSales, prevSales),
        totalIncome,
        paymentCount,
        previousMonthIncome: prevIncome,
        incomeChangePercent: computePercentChange(totalIncome, prevIncome),
        outstandingAmount,
        unpaidInvoiceCount: unpaid.length,
        untrackedHistoricalAdvance: untracked.reduce((s, i) => s + (i.advanceReceived || 0), 0),
        untrackedHistoricalCount: untracked.length,
      },
    });
  }
}

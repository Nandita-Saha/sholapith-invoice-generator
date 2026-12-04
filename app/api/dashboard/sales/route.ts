import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Invoice from '@/models/Invoice';
import { requireAuth } from '@/lib/session';
import {
  BUSINESS_TIMEZONE,
  MONTH_NAMES,
  SHORT_MONTH_NAMES,
  getBusinessMonthYearFromDate,
  getBusinessYearBounds,
  getCurrentBusinessMonthYear,
} from '@/lib/dateUtils';
import { getLocalInvoices } from '@/lib/localStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const yearParam = searchParams.get('year');
  const year = yearParam !== null ? Number(yearParam) : getCurrentBusinessMonthYear().year;

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json(
      { success: false, error: 'Invalid year parameter. Expected an integer between 2000 and 2100.' },
      { status: 400 }
    );
  }

  const yearBounds = getBusinessYearBounds(year);

  const buildYearSeries = (map: Map<number, { totalSales: number; invoiceCount: number }>) =>
    SHORT_MONTH_NAMES.map((label, idx) => {
      const m = idx + 1;
      const entry = map.get(m);
      return {
        month: m,
        label,
        fullLabel: MONTH_NAMES[idx],
        totalSales: entry?.totalSales ?? 0,
        invoiceCount: entry?.invoiceCount ?? 0,
      };
    });

  try {
    await connectDB();

    const rows = await Invoice.aggregate([
      {
        $match: {
          isCancelled: { $ne: true },
          invoiceDate: { $gte: yearBounds.start, $lt: yearBounds.end },
        },
      },
      {
        $group: {
          _id: { $month: { date: '$invoiceDate', timezone: BUSINESS_TIMEZONE } },
          totalSales: { $sum: '$totalAmount' },
          invoiceCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const map = new Map<number, { totalSales: number; invoiceCount: number }>();
    for (const r of rows) {
      map.set(r._id, { totalSales: r.totalSales, invoiceCount: r.invoiceCount });
    }

    return NextResponse.json({
      success: true,
      data: {
        year,
        months: buildYearSeries(map),
      },
    });
  } catch (error) {
    console.warn('MongoDB sales chart error, falling back to local store:', error);
    const invoices = await getLocalInvoices();
    const map = new Map<number, { totalSales: number; invoiceCount: number }>();

    for (const inv of invoices) {
      if (inv.isCancelled) continue;
      const my = getBusinessMonthYearFromDate(inv.invoiceDate);
      if (my.year !== year) continue;
      const prev = map.get(my.month) || { totalSales: 0, invoiceCount: 0 };
      map.set(my.month, {
        totalSales: prev.totalSales + (inv.totalAmount || 0),
        invoiceCount: prev.invoiceCount + 1,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        year,
        months: buildYearSeries(map),
      },
    });
  }
}

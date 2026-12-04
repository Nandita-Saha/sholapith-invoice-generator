import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { requireAuth } from '@/lib/session';
import {
  BUSINESS_TIMEZONE,
  MONTH_NAMES,
  SHORT_MONTH_NAMES,
  getBusinessMonthYearFromDate,
  getBusinessYearBounds,
  getCurrentBusinessMonthYear,
} from '@/lib/dateUtils';
import { getLocalPayments } from '@/lib/localStore';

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

  const buildYearSeries = (map: Map<number, { totalIncome: number; paymentCount: number }>) =>
    SHORT_MONTH_NAMES.map((label, idx) => {
      const m = idx + 1;
      const entry = map.get(m);
      return {
        month: m,
        label,
        fullLabel: MONTH_NAMES[idx],
        totalIncome: entry?.totalIncome ?? 0,
        paymentCount: entry?.paymentCount ?? 0,
      };
    });

  try {
    await connectDB();

    const rows = await Payment.aggregate([
      {
        $match: {
          isCancelled: { $ne: true },
          paymentDate: { $gte: yearBounds.start, $lt: yearBounds.end },
        },
      },
      {
        $group: {
          _id: { $month: { date: '$paymentDate', timezone: BUSINESS_TIMEZONE } },
          totalIncome: { $sum: '$amount' },
          paymentCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const map = new Map<number, { totalIncome: number; paymentCount: number }>();
    for (const r of rows) {
      map.set(r._id, { totalIncome: r.totalIncome, paymentCount: r.paymentCount });
    }

    return NextResponse.json({
      success: true,
      data: {
        year,
        months: buildYearSeries(map),
      },
    });
  } catch (error) {
    console.warn('MongoDB income chart error, falling back to local store:', error);
    const payments = await getLocalPayments();
    const map = new Map<number, { totalIncome: number; paymentCount: number }>();

    for (const p of payments) {
      if (p.isCancelled) continue;
      const my = getBusinessMonthYearFromDate(p.paymentDate);
      if (my.year !== year) continue;
      const prev = map.get(my.month) || { totalIncome: 0, paymentCount: 0 };
      map.set(my.month, {
        totalIncome: prev.totalIncome + (p.amount || 0),
        paymentCount: prev.paymentCount + 1,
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

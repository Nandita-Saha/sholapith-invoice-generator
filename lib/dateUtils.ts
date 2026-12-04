export const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata';

const IST_OFFSET_MINUTES = 330; // UTC+05:30

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Returns the current { year, month (1-12) } in the business's local timezone (Asia/Kolkata).
 */
export function getCurrentBusinessMonthYear(now: Date = new Date()): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1);
  return { year, month };
}

/**
 * Returns exact UTC Date boundaries [start, end) for a given calendar month (1-12)
 * in the business timezone (Asia/Kolkata, UTC+05:30).
 */
export function getBusinessMonthBounds(year: number, month: number): { start: Date; end: Date } {
  // Start of month 00:00:00.000 in UTC+05:30
  const startUtcMs = Date.UTC(year, month - 1, 1, 0, 0, 0, 0) - IST_OFFSET_MINUTES * 60 * 1000;
  // Start of next month 00:00:00.000 in UTC+05:30 (exclusive upper bound)
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const endUtcMs = Date.UTC(nextYear, nextMonth - 1, 1, 0, 0, 0, 0) - IST_OFFSET_MINUTES * 60 * 1000;

  return {
    start: new Date(startUtcMs),
    end: new Date(endUtcMs),
  };
}

/**
 * Returns exact UTC Date boundaries [start, end) for an entire calendar year
 * in the business timezone (Asia/Kolkata, UTC+05:30).
 */
export function getBusinessYearBounds(year: number): { start: Date; end: Date } {
  const startUtcMs = Date.UTC(year, 0, 1, 0, 0, 0, 0) - IST_OFFSET_MINUTES * 60 * 1000;
  const endUtcMs = Date.UTC(year + 1, 0, 1, 0, 0, 0, 0) - IST_OFFSET_MINUTES * 60 * 1000;

  return {
    start: new Date(startUtcMs),
    end: new Date(endUtcMs),
  };
}

/**
 * Returns { year, month (1-12) } for any Date in the business timezone.
 */
export function getBusinessMonthYearFromDate(date: Date | string): { year: number; month: number } {
  const d = typeof date === 'string' ? new Date(date) : date;
  return getCurrentBusinessMonthYear(d);
}

/**
 * Parses a date input string (YYYY-MM-DD or ISO) into a Date anchored at noon IST
 * if date-only, avoiding UTC midnight shifting into the previous day.
 */
export function parseBusinessDate(dateStr: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T12:00:00+05:30`);
  }
  return new Date(dateStr);
}

/**
 * Validates month (1-12) and year (2000-2100) query params.
 */
export function parseMonthYearParams(
  monthParam: string | null,
  yearParam: string | null
): { valid: true; month: number; year: number } | { valid: false; error: string } {
  const current = getCurrentBusinessMonthYear();
  const month = monthParam !== null ? Number(monthParam) : current.month;
  const year = yearParam !== null ? Number(yearParam) : current.year;

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return { valid: false, error: 'Invalid month parameter. Expected an integer between 1 and 12.' };
  }
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return { valid: false, error: 'Invalid year parameter. Expected an integer between 2000 and 2100.' };
  }
  return { valid: true, month, year };
}

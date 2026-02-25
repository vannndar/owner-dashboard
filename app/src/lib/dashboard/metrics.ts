export type PeriodKey = "this_month" | "last_3_months" | "last_6_months" | "year_to_date";

export interface KpiDelta {
  current: number;
  previous: number;
  delta: number;
  deltaPct: number | null;
}

export interface TrendPoint {
  period: string;
  revenue: number;
  expense: number;
  netIncome: number;
}

export interface DailyMetricPoint {
  branchId: string;
  metricDate: string;
  revenue: number;
  expense: number;
  netIncome: number;
  entriesCount: number;
}

export interface PeriodRanges {
  currentFrom: string;
  currentTo: string;
  previousFrom: string;
  previousTo: string;
  queryFrom: string;
  queryTo: string;
  trendFrom: string;
}

function toDateOnlyString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function endOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
}

function addMonths(date: Date, delta: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1));
}

function monthDiffInclusive(from: Date, to: Date): number {
  return (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth()) + 1;
}

function minDateOnly(a: string, b: string): string {
  return a <= b ? a : b;
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" });
}

export function getPeriodRanges(period: PeriodKey, now: Date = new Date()): PeriodRanges {
  const currentMonthStart = startOfMonth(now);
  const currentMonthEnd = endOfMonth(now);

  let currentStart = currentMonthStart;
  const currentEnd = currentMonthEnd;

  if (period === "last_3_months") {
    currentStart = addMonths(currentMonthStart, -2);
  } else if (period === "last_6_months") {
    currentStart = addMonths(currentMonthStart, -5);
  } else if (period === "year_to_date") {
    currentStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  }

  const months = monthDiffInclusive(currentStart, currentEnd);
  const previousStart = addMonths(currentStart, -months);
  const previousEnd = endOfMonth(addMonths(currentStart, -1));
  const trendFrom = addMonths(currentMonthStart, -5);

  const currentFrom = toDateOnlyString(currentStart);
  const currentTo = toDateOnlyString(currentEnd);
  const previousFrom = toDateOnlyString(previousStart);
  const previousTo = toDateOnlyString(previousEnd);
  const trendFromDate = toDateOnlyString(trendFrom);

  return {
    currentFrom,
    currentTo,
    previousFrom,
    previousTo,
    queryFrom: minDateOnly(previousFrom, trendFromDate),
    queryTo: currentTo,
    trendFrom: trendFromDate,
  };
}

function sumForRange(
  rows: DailyMetricPoint[],
  from: string,
  to: string
): { revenue: number; expense: number; netIncome: number; entriesCount: number } {
  return rows.reduce(
    (acc, row) => {
      if (row.metricDate < from || row.metricDate > to) return acc;
      acc.revenue += row.revenue;
      acc.expense += row.expense;
      acc.netIncome += row.netIncome;
      acc.entriesCount += row.entriesCount;
      return acc;
    },
    { revenue: 0, expense: 0, netIncome: 0, entriesCount: 0 }
  );
}

export function computeKpiDelta(current: number, previous: number): KpiDelta {
  const delta = current - previous;
  const deltaPct =
    previous === 0
      ? current === 0
        ? 0
        : null
      : (delta / Math.abs(previous)) * 100;

  return {
    current,
    previous,
    delta,
    deltaPct,
  };
}

export function buildTrend(rows: DailyMetricPoint[], trendFrom: string, trendTo: string): TrendPoint[] {
  const start = new Date(`${trendFrom}T00:00:00Z`);
  const end = new Date(`${trendTo}T00:00:00Z`);
  const bucket = new Map<string, TrendPoint>();

  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  const endCursor = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  while (cursor <= endCursor) {
    const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`;
    bucket.set(key, {
      period: monthLabel(cursor),
      revenue: 0,
      expense: 0,
      netIncome: 0,
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  for (const row of rows) {
    if (row.metricDate < trendFrom || row.metricDate > trendTo) continue;
    const key = row.metricDate.slice(0, 7);
    const current = bucket.get(key);
    if (!current) continue;
    current.revenue += row.revenue;
    current.expense += row.expense;
    current.netIncome += row.netIncome;
  }

  return Array.from(bucket.values());
}

export function summarizePeriod(rows: DailyMetricPoint[], ranges: PeriodRanges) {
  const current = sumForRange(rows, ranges.currentFrom, ranges.currentTo);
  const previous = sumForRange(rows, ranges.previousFrom, ranges.previousTo);

  return {
    current,
    previous,
    revenueDelta: computeKpiDelta(current.revenue, previous.revenue),
    expenseDelta: computeKpiDelta(current.expense, previous.expense),
    netIncomeDelta: computeKpiDelta(current.netIncome, previous.netIncome),
    entriesDelta: computeKpiDelta(current.entriesCount, previous.entriesCount),
  };
}

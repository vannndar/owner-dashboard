import test from "node:test";
import assert from "node:assert/strict";
import { buildTrend, getPeriodRanges, summarizePeriod, type DailyMetricPoint } from "@/lib/dashboard/metrics";

test("getPeriodRanges returns deterministic windows", () => {
  const now = new Date("2026-02-15T00:00:00.000Z");
  const ranges = getPeriodRanges("last_3_months", now);

  assert.equal(ranges.currentFrom, "2025-12-01");
  assert.equal(ranges.currentTo, "2026-02-28");
  assert.equal(ranges.previousFrom, "2025-09-01");
  assert.equal(ranges.previousTo, "2025-11-30");
  assert.equal(ranges.trendFrom, "2025-09-01");
});

test("summarizePeriod computes KPI deltas correctly", () => {
  const now = new Date("2026-02-15T00:00:00.000Z");
  const ranges = getPeriodRanges("this_month", now);
  const rows: DailyMetricPoint[] = [
    {
      branchId: "b-1",
      metricDate: "2026-02-10",
      revenue: 2_000_000,
      expense: 500_000,
      netIncome: 1_500_000,
      entriesCount: 10,
    },
    {
      branchId: "b-1",
      metricDate: "2026-01-10",
      revenue: 1_000_000,
      expense: 600_000,
      netIncome: 400_000,
      entriesCount: 6,
    },
  ];

  const summary = summarizePeriod(rows, ranges);
  assert.equal(summary.current.revenue, 2_000_000);
  assert.equal(summary.previous.revenue, 1_000_000);
  assert.equal(summary.revenueDelta.delta, 1_000_000);
  assert.equal(summary.revenueDelta.deltaPct, 100);
});

test("buildTrend returns fixed monthly buckets even when sparse", () => {
  const rows: DailyMetricPoint[] = [
    {
      branchId: "b-1",
      metricDate: "2026-02-01",
      revenue: 1_000,
      expense: 500,
      netIncome: 500,
      entriesCount: 1,
    },
  ];

  const trend = buildTrend(rows, "2025-09-01", "2026-02-28");
  assert.equal(trend.length, 6);
  assert.equal(trend.at(-1)?.revenue, 1_000);
});


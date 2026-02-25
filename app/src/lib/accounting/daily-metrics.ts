import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { DailyMetricPoint } from "@/lib/dashboard/metrics";

function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

function toDateKey(rawDate: string): string {
  return rawDate.slice(0, 10);
}

function toMonthKey(rawDate: string): string {
  return rawDate.slice(0, 7);
}

export async function fetchDailyMetrics(
  supabase: SupabaseClient<Database>,
  branchIds: string[],
  from: string,
  to: string
): Promise<DailyMetricPoint[]> {
  if (branchIds.length === 0) return [];

  const { data, error } = await supabase
    .from("daily_branch_metrics")
    .select("branch_id,metric_date,revenue,expense,net_income,entries_count")
    .in("branch_id", branchIds)
    .gte("metric_date", from)
    .lte("metric_date", to);

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => ({
    branchId: row.branch_id,
    metricDate: row.metric_date,
    revenue: toNumber(row.revenue),
    expense: toNumber(row.expense),
    netIncome: toNumber(row.net_income),
    entriesCount: row.entries_count,
  }));
}

export async function calculateDailyMetricsFromRaw(
  supabase: SupabaseClient<Database>,
  branchIds: string[],
  from: string,
  to: string
): Promise<DailyMetricPoint[]> {
  if (branchIds.length === 0) return [];

  const { data: accounts, error: accountError } = await supabase
    .from("accounts")
    .select("branch_id,code,type")
    .in("branch_id", branchIds);
  if (accountError) throw accountError;

  const accountTypeByBranchCode = new Map<string, Database["public"]["Enums"]["account_type"]>();
  for (const acc of accounts ?? []) {
    accountTypeByBranchCode.set(`${acc.branch_id}:${acc.code}`, acc.type);
  }

  const { data: entries, error: entryError } = await supabase
    .from("journal_entries")
    .select("id,branch_id,entry_date,entry_type")
    .in("branch_id", branchIds)
    .gte("entry_date", from)
    .lte("entry_date", to)
    .in("entry_type", ["UMUM", "PENYESUAIAN"]);
  if (entryError) throw entryError;

  const entryIds = (entries ?? []).map((entry) => entry.id);
  if (entryIds.length === 0) return [];

  const { data: lines, error: lineError } = await supabase
    .from("journal_lines")
    .select("entry_id,account_code,debit,credit")
    .in("entry_id", entryIds);
  if (lineError) throw lineError;

  const entryById = new Map<string, { branchId: string; date: string }>();
  for (const entry of entries ?? []) {
    entryById.set(entry.id, {
      branchId: entry.branch_id,
      date: toDateKey(entry.entry_date),
    });
  }

  const entryCountByBranchDate = new Map<string, Set<string>>();
  for (const entry of entries ?? []) {
    const key = `${entry.branch_id}:${toDateKey(entry.entry_date)}`;
    const current = entryCountByBranchDate.get(key) ?? new Set<string>();
    current.add(entry.id);
    entryCountByBranchDate.set(key, current);
  }

  const byBranchDate = new Map<string, { revenue: number; expense: number }>();
  for (const line of lines ?? []) {
    const entry = entryById.get(line.entry_id);
    if (!entry) continue;

    const accountType = accountTypeByBranchCode.get(`${entry.branchId}:${line.account_code}`);
    if (!accountType) continue;

    const key = `${entry.branchId}:${entry.date}`;
    const current = byBranchDate.get(key) ?? { revenue: 0, expense: 0 };

    if (accountType === "PENDAPATAN") {
      current.revenue += toNumber(line.credit) - toNumber(line.debit);
    } else if (accountType === "BEBAN") {
      current.expense += toNumber(line.debit) - toNumber(line.credit);
    }

    byBranchDate.set(key, current);
  }

  const result: DailyMetricPoint[] = [];
  for (const [key, totals] of byBranchDate.entries()) {
    const [branchId, metricDate] = key.split(":");
    const countKey = `${branchId}:${metricDate}`;
    const entriesCount = entryCountByBranchDate.get(countKey)?.size ?? 0;
    result.push({
      branchId,
      metricDate,
      revenue: totals.revenue,
      expense: totals.expense,
      netIncome: totals.revenue - totals.expense,
      entriesCount,
    });
  }

  return result.sort((a, b) => a.metricDate.localeCompare(b.metricDate));
}

export async function rebuildDailyMetricsForBranch(
  supabase: SupabaseClient<Database>,
  branchId: string,
  from?: string,
  to?: string
): Promise<void> {
  const { data: boundsData, error: boundsError } = await supabase
    .from("journal_entries")
    .select("entry_date")
    .eq("branch_id", branchId)
    .in("entry_type", ["UMUM", "PENYESUAIAN"])
    .order("entry_date", { ascending: true });

  if (boundsError) throw boundsError;

  const allDates = (boundsData ?? []).map((row) => row.entry_date);
  if (allDates.length === 0) {
    await supabase.from("daily_branch_metrics").delete().eq("branch_id", branchId);
    return;
  }

  const computedFrom = from ?? allDates[0];
  const computedTo = to ?? allDates[allDates.length - 1];

  const rows = await calculateDailyMetricsFromRaw(supabase, [branchId], computedFrom, computedTo);

  const deleteQuery = supabase.from("daily_branch_metrics").delete().eq("branch_id", branchId);
  const { error: deleteError } = from && to
    ? await deleteQuery.gte("metric_date", computedFrom).lte("metric_date", computedTo)
    : await deleteQuery;
  if (deleteError) throw deleteError;

  if (rows.length === 0) return;

  const payload = rows.map((row) => ({
    branch_id: row.branchId,
    metric_date: row.metricDate,
    revenue: row.revenue,
    expense: row.expense,
    net_income: row.netIncome,
    entries_count: row.entriesCount,
  }));

  const { error: upsertError } = await supabase
    .from("daily_branch_metrics")
    .upsert(payload, { onConflict: "branch_id,metric_date" });

  if (upsertError) throw upsertError;
}

export function sumMetricsByBranchMonth(
  rows: DailyMetricPoint[]
): Map<string, { revenue: number; expense: number; netIncome: number; entriesCount: number }> {
  const result = new Map<string, { revenue: number; expense: number; netIncome: number; entriesCount: number }>();

  for (const row of rows) {
    const key = `${row.branchId}:${toMonthKey(row.metricDate)}`;
    const current = result.get(key) ?? { revenue: 0, expense: 0, netIncome: 0, entriesCount: 0 };
    current.revenue += row.revenue;
    current.expense += row.expense;
    current.netIncome += row.netIncome;
    current.entriesCount += row.entriesCount;
    result.set(key, current);
  }

  return result;
}


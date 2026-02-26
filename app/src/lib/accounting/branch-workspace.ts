import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Enums } from "@/lib/supabase/types";
import { calculateLedger, type RawJournalLine } from "@/lib/accounting/ledger";
import {
  aggregateAccountBalances,
  calculateBalanceSheet,
  calculateIncomeStatement,
  calculateTrialBalance,
  type BalanceSheetData,
  type IncomeStatementData,
  type TrialBalanceLine,
} from "@/lib/accounting/reports";
import type { LedgerLine } from "@/lib/accounting/ledger";
import {
  buildTrend,
  getPeriodRanges,
  summarizePeriod,
  type PeriodKey,
  type TrendPoint,
  type KpiDelta,
} from "@/lib/dashboard/metrics";
import { calculateDailyMetricsFromRaw, fetchDailyMetrics } from "@/lib/accounting/daily-metrics";

export interface BranchWorkspaceContext {
  businessId: string;
  businessName: string;
  branchId: string;
  branchName: string;
  branchAddress: string | null;
  branchIsActive: boolean;
  branchApiKeyLast4: string;
}

export interface BranchAccount {
  code: string;
  name: string;
  type: Enums<"account_type">;
  normalBalance: Enums<"normal_balance">;
}

export interface BranchJournalLine {
  accountCode: string;
  accountName: string;
  ref: string | null;
  debit: number;
  credit: number;
}

export interface BranchJournalEntry {
  id: string;
  rawDate: string;
  date: string;
  referenceNo: string;
  entryType: Enums<"entry_type">;
  description: string | null;
  source: Enums<"entry_source">;
  createdByUserId: string | null;
  lines: BranchJournalLine[];
}

export interface BranchLedgerAccount {
  code: string;
  name: string;
  type: Enums<"account_type">;
  normalBalance: Enums<"normal_balance">;
  lines: LedgerLine[];
}

export interface BranchAccountingBundle {
  accounts: BranchAccount[];
  journalEntries: BranchJournalEntry[];
  ledgerByAccount: Record<string, BranchLedgerAccount>;
  trialBalance: TrialBalanceLine[];
  postClosingTrialBalance: TrialBalanceLine[];
  incomeStatement: IncomeStatementData;
  balanceSheet: BalanceSheetData;
}

export interface BranchReportBundle {
  trialBalance: TrialBalanceLine[];
  postClosingTrialBalance: TrialBalanceLine[];
  incomeStatement: IncomeStatementData;
  balanceSheet: BalanceSheetData;
}

export interface BranchMetricsSummary {
  period: PeriodKey;
  totalRevenue: number;
  totalExpense: number;
  totalNetIncome: number;
  totalEntries: number;
  trend: TrendPoint[];
  revenueDelta: KpiDelta;
  expenseDelta: KpiDelta;
  netIncomeDelta: KpiDelta;
}

type BranchContextRow = Database["public"]["Tables"]["branches"]["Row"];
type BusinessContextRow = Database["public"]["Tables"]["businesses"]["Row"];
type JournalEntryProjection = {
  id: string;
  entry_date: string;
  reference_no: string;
  entry_type: Enums<"entry_type">;
  description: string | null;
  source: Enums<"entry_source">;
  created_by_user_id: string | null;
};
type JournalLineProjection = Pick<
  Database["public"]["Tables"]["journal_lines"]["Row"],
  "entry_id" | "account_code" | "account_name" | "ref" | "debit" | "credit"
>;

function formatDateID(rawDate: string): string {
  const date = new Date(`${rawDate}T00:00:00.000Z`);
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(date.getUTCFullYear()).slice(2);
  return `${dd}/${mm}/${yy}`;
}

function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

function buildRawLedgerLines(
  entriesById: Map<string, JournalEntryProjection>,
  lines: JournalLineProjection[]
): RawJournalLine[] {
  const raw: RawJournalLine[] = [];
  for (const line of lines) {
    const entry = entriesById.get(line.entry_id);
    if (!entry) continue;
    raw.push({
      entryId: line.entry_id,
      accountCode: line.account_code,
      accountName: line.account_name,
      ref: line.ref,
      debit: toNumber(line.debit),
      credit: toNumber(line.credit),
      entry: {
        date: new Date(`${entry.entry_date}T00:00:00.000Z`),
        referenceNo: entry.reference_no,
        description: entry.description,
      },
    });
  }
  return raw;
}

export function parsePeriod(value: string | undefined): PeriodKey {
  if (value === "this_month" || value === "last_3_months" || value === "last_6_months" || value === "year_to_date") {
    return value;
  }
  return "this_month";
}

export async function loadBranchWorkspaceContext({
  ownerId,
  businessId,
  branchId,
}: {
  ownerId: string;
  businessId: string;
  branchId: string;
}): Promise<BranchWorkspaceContext> {
  const supabase = await createSupabaseServerClient();

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id,name,owner_id")
    .eq("id", businessId)
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (businessError) throw businessError;
  if (!business) notFound();

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id,name,address,is_active,api_key_last4,business_id")
    .eq("id", branchId)
    .eq("business_id", business.id)
    .maybeSingle();
  if (branchError) throw branchError;
  if (!branch) notFound();

  return toWorkspaceContext(business, branch);
}

function toWorkspaceContext(business: Pick<BusinessContextRow, "id" | "name">, branch: Pick<BranchContextRow, "id" | "name" | "address" | "is_active" | "api_key_last4">): BranchWorkspaceContext {
  return {
    businessId: business.id,
    businessName: business.name,
    branchId: branch.id,
    branchName: branch.name,
    branchAddress: branch.address,
    branchIsActive: branch.is_active,
    branchApiKeyLast4: branch.api_key_last4,
  };
}

export async function loadBranchAccountingBundle(branchId: string): Promise<BranchAccountingBundle> {
  const supabase = await createSupabaseServerClient();

  const { data: accounts, error: accountError } = await supabase
    .from("accounts")
    .select("code,name,type,normal_balance")
    .eq("branch_id", branchId)
    .order("code", { ascending: true });
  if (accountError) throw accountError;

  let entries: JournalEntryProjection[] = [];
  const entriesWithSource = await supabase
    .from("journal_entries")
    .select("id,entry_date,reference_no,entry_type,description,source,created_by_user_id")
    .eq("branch_id", branchId)
    .order("entry_date", { ascending: true })
    .order("reference_no", { ascending: true });

  if (entriesWithSource.error?.code === "42703") {
    const entriesLegacy = await supabase
      .from("journal_entries")
      .select("id,entry_date,reference_no,entry_type,description")
      .eq("branch_id", branchId)
      .order("entry_date", { ascending: true })
      .order("reference_no", { ascending: true });
    if (entriesLegacy.error) throw entriesLegacy.error;
    entries = (entriesLegacy.data ?? []).map((entry) => ({
      id: entry.id,
      entry_date: entry.entry_date,
      reference_no: entry.reference_no,
      entry_type: entry.entry_type,
      description: entry.description,
      source: "SYNC",
      created_by_user_id: null,
    }));
  } else if (entriesWithSource.error) {
    throw entriesWithSource.error;
  } else {
    entries = (entriesWithSource.data ?? []).map((entry) => ({
      id: entry.id,
      entry_date: entry.entry_date,
      reference_no: entry.reference_no,
      entry_type: entry.entry_type,
      description: entry.description,
      source: entry.source ?? "SYNC",
      created_by_user_id: entry.created_by_user_id ?? null,
    }));
  }

  const entryIds = entries.map((entry) => entry.id);
  const { data: lines, error: lineError } = entryIds.length
    ? await supabase
        .from("journal_lines")
        .select("entry_id,account_code,account_name,ref,debit,credit")
        .in("entry_id", entryIds)
    : { data: [], error: null };
  if (lineError) throw lineError;

  const linesByEntryId = new Map<string, JournalLineProjection[]>();
  for (const line of lines ?? []) {
    const current = linesByEntryId.get(line.entry_id) ?? [];
    current.push(line);
    linesByEntryId.set(line.entry_id, current);
  }

  const entriesById = new Map<string, JournalEntryProjection>();
  for (const entry of entries) {
    entriesById.set(entry.id, entry);
  }

  const journalEntries: BranchJournalEntry[] = entries.map((entry) => ({
    id: entry.id,
    rawDate: entry.entry_date,
    date: formatDateID(entry.entry_date),
    referenceNo: entry.reference_no,
    entryType: entry.entry_type,
    description: entry.description,
    source: entry.source,
    createdByUserId: entry.created_by_user_id,
    lines: (linesByEntryId.get(entry.id) ?? []).map((line) => ({
      accountCode: line.account_code,
      accountName: line.account_name,
      ref: line.ref,
      debit: toNumber(line.debit),
      credit: toNumber(line.credit),
    })),
  }));

  const rawLines = buildRawLedgerLines(entriesById, lines ?? []);
  const accountProjection: BranchAccount[] = (accounts ?? []).map((account) => ({
    code: account.code,
    name: account.name,
    type: account.type,
    normalBalance: account.normal_balance,
  }));

  const ledgerByAccount: Record<string, BranchLedgerAccount> = {};
  for (const account of accountProjection) {
    const accountLines = rawLines.filter((line) => line.accountCode === account.code);
    ledgerByAccount[account.code] = {
      code: account.code,
      name: account.name,
      type: account.type,
      normalBalance: account.normalBalance,
      lines: calculateLedger(accountLines, account.normalBalance),
    };
  }

  const adjustedLines = rawLines.filter(
    (line) => {
      const entry = entriesById.get(line.entryId);
      return entry?.entry_type === "UMUM" || entry?.entry_type === "PENYESUAIAN";
    }
  ).map((line) => ({
    ...line,
    entry: {
      ...line.entry,
      entryType: (entriesById.get(line.entryId)?.entry_type ?? "UMUM") as Enums<"entry_type">,
    },
  }));

  const allLinesWithType = rawLines.map((line) => ({
    ...line,
    entry: {
      ...line.entry,
      entryType: (entriesById.get(line.entryId)?.entry_type ?? "UMUM") as Enums<"entry_type">,
    },
  }));

  const adjustedBalances = aggregateAccountBalances(adjustedLines, accountProjection);
  const trialBalance = calculateTrialBalance(adjustedBalances);
  const incomeStatement = calculateIncomeStatement(adjustedBalances);
  const balanceSheet = calculateBalanceSheet(adjustedBalances, incomeStatement.netIncome);
  const closingBalances = aggregateAccountBalances(allLinesWithType, accountProjection);
  const postClosingTrialBalance = calculateTrialBalance(closingBalances);

  return {
    accounts: accountProjection,
    journalEntries,
    ledgerByAccount,
    trialBalance,
    postClosingTrialBalance,
    incomeStatement,
    balanceSheet,
  };
}

export async function loadBranchMetricsSummary(branchId: string, period: PeriodKey): Promise<BranchMetricsSummary> {
  const supabase = await createSupabaseServerClient();
  return getBranchMetricsSummaryFromClient(supabase, branchId, period);
}

export function computeReportsFromEntries(
  accounts: BranchAccount[],
  entries: BranchJournalEntry[],
  range?: { from: string; to: string }
): BranchReportBundle {
  const selectedEntries = range
    ? entries.filter((entry) => entry.rawDate >= range.from && entry.rawDate <= range.to)
    : entries;

  const normalizedLines = selectedEntries.flatMap((entry) =>
    entry.lines.map((line) => ({
      accountCode: line.accountCode,
      accountName: line.accountName,
      debit: line.debit,
      credit: line.credit,
      entry: { entryType: entry.entryType },
    }))
  );

  const adjustedLines = normalizedLines.filter(
    (line) => line.entry.entryType === "UMUM" || line.entry.entryType === "PENYESUAIAN"
  );

  const adjustedBalances = aggregateAccountBalances(adjustedLines, accounts);
  const trialBalance = calculateTrialBalance(adjustedBalances);
  const incomeStatement = calculateIncomeStatement(adjustedBalances);
  const balanceSheet = calculateBalanceSheet(adjustedBalances, incomeStatement.netIncome);

  const closingBalances = aggregateAccountBalances(normalizedLines, accounts);
  const postClosingTrialBalance = calculateTrialBalance(closingBalances);

  return {
    trialBalance,
    postClosingTrialBalance,
    incomeStatement,
    balanceSheet,
  };
}

export async function getBranchMetricsSummaryFromClient(
  supabase: SupabaseClient<Database>,
  branchId: string,
  period: PeriodKey
): Promise<BranchMetricsSummary> {
  const ranges = getPeriodRanges(period);

  let metricRows = [] as Awaited<ReturnType<typeof fetchDailyMetrics>>;
  try {
    metricRows = await fetchDailyMetrics(supabase, [branchId], ranges.queryFrom, ranges.queryTo);
  } catch {
    metricRows = [];
  }

  if (metricRows.length === 0) {
    metricRows = await calculateDailyMetricsFromRaw(supabase, [branchId], ranges.queryFrom, ranges.queryTo);
  }

  const summary = summarizePeriod(metricRows, ranges);
  const trend = buildTrend(metricRows, ranges.trendFrom, ranges.currentTo);

  return {
    period,
    totalRevenue: summary.current.revenue,
    totalExpense: summary.current.expense,
    totalNetIncome: summary.current.netIncome,
    totalEntries: summary.current.entriesCount,
    trend,
    revenueDelta: summary.revenueDelta,
    expenseDelta: summary.expenseDelta,
    netIncomeDelta: summary.netIncomeDelta,
  };
}

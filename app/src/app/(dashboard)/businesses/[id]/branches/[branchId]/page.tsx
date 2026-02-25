import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Key } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BranchAccountingTabs } from "@/components/accounting/BranchAccountingTabs";
import { BranchInsightCards } from "@/components/accounting/BranchInsightCards";
import {
  aggregateAccountBalances,
  calculateIncomeStatement,
  calculateTrialBalance,
  calculateBalanceSheet,
} from "@/lib/accounting/reports";
import { calculateLedger } from "@/lib/accounting/ledger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";

function toDateOnly(dateString: string): string {
  return dateString;
}

function formatDateID(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00Z`);
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(date.getUTCFullYear()).slice(2);
  return `${dd}/${mm}/${yy}`;
}

function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

export const dynamic = "force-dynamic";

export default async function BranchPage({
  params,
}: {
  params: Promise<{ id: string; branchId: string }>;
}) {
  const { id, branchId } = await params;
  const user = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id,name")
    .eq("id", id)
    .eq("owner_id", user.id)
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

  const { data: accounts, error: accountError } = await supabase
    .from("accounts")
    .select("code,name,type,normal_balance")
    .eq("branch_id", branch.id)
    .order("code", { ascending: true });

  if (accountError) throw accountError;

  const { data: entries, error: entryError } = await supabase
    .from("journal_entries")
    .select("id,entry_date,reference_no,entry_type,description")
    .eq("branch_id", branch.id)
    .order("entry_date", { ascending: true });

  if (entryError) throw entryError;

  const entryIds = (entries ?? []).map((entry) => entry.id);

  const { data: lines, error: lineError } = entryIds.length
    ? await supabase
        .from("journal_lines")
        .select("entry_id,account_code,account_name,ref,debit,credit")
        .in("entry_id", entryIds)
    : { data: [], error: null };

  if (lineError) throw lineError;

  const linesByEntryId = new Map<string, typeof lines>();
  for (const line of lines ?? []) {
    const current = linesByEntryId.get(line.entry_id) ?? [];
    current.push(line);
    linesByEntryId.set(line.entry_id, current);
  }

  const allLines = (entries ?? []).flatMap((entry) =>
    (linesByEntryId.get(entry.id) ?? []).map((line) => ({
      entryId: entry.id,
      accountCode: line.account_code,
      accountName: line.account_name,
      ref: line.ref,
      debit: toNumber(line.debit),
      credit: toNumber(line.credit),
      entry: {
        date: new Date(`${entry.entry_date}T00:00:00.000Z`),
        referenceNo: entry.reference_no,
        entryType: entry.entry_type,
        description: entry.description,
      },
    }))
  );

  const journalEntries = (entries ?? []).map((entry) => ({
    id: entry.id,
    rawDate: toDateOnly(entry.entry_date),
    date: formatDateID(entry.entry_date),
    referenceNo: entry.reference_no,
    entryType: entry.entry_type,
    description: entry.description,
    lines: (linesByEntryId.get(entry.id) ?? []).map((line) => ({
      accountCode: line.account_code,
      accountName: line.account_name,
      ref: line.ref,
      debit: toNumber(line.debit),
      credit: toNumber(line.credit),
    })),
  }));

  const ledgerByAccount: Record<
    string,
    { code: string; name: string; type: string; normalBalance: string; lines: ReturnType<typeof calculateLedger> }
  > = {};

  for (const account of accounts ?? []) {
    const accountLines = allLines.filter((line) => line.accountCode === account.code);
    ledgerByAccount[account.code] = {
      code: account.code,
      name: account.name,
      type: account.type,
      normalBalance: account.normal_balance,
      lines: calculateLedger(accountLines, account.normal_balance),
    };
  }

  const accountProjection = (accounts ?? []).map((account) => ({
    code: account.code,
    name: account.name,
    type: account.type,
    normalBalance: account.normal_balance,
  }));

  const adjLines = allLines.filter((line) => line.entry.entryType === "UMUM" || line.entry.entryType === "PENYESUAIAN");
  const adjBalances = aggregateAccountBalances(adjLines, accountProjection);
  const trialBalance = calculateTrialBalance(adjBalances);
  const incomeStatement = calculateIncomeStatement(adjBalances);
  const balanceSheet = calculateBalanceSheet(adjBalances, incomeStatement.netIncome);
  const closingBalances = aggregateAccountBalances(allLines, accountProjection);
  const postClosingTB = calculateTrialBalance(closingBalances);

  return (
    <div className="mx-auto flex h-[calc(100vh-6.5rem)] max-w-7xl flex-col gap-3 overflow-hidden lg:h-[calc(100vh-5rem)]">
      <div className="sticky top-[4.8rem] z-10 surface-1 border border-[var(--border)] px-4 py-3 lg:top-2">
        <Link
          href={`/businesses/${id}`}
          className="mb-2 inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-strong)]"
        >
          <ArrowLeft className="h-4 w-4" /> {business.name}
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-0.5 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--brand)]" />
              <h1 className="text-lg font-semibold text-[var(--text-strong)]">{branch.name}</h1>
              <Badge variant="outline" className="text-[10px]">
                {branch.is_active ? "Aktif" : "Nonaktif"}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {business.name} � {branch.address ?? "Alamat belum diset"}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elev-2)] px-3 py-1.5 text-xs">
            <Key className="h-3 w-3 text-[var(--text-muted)]" />
            <span className="text-[var(--text-muted)]">API Key:</span>
            <code className="text-[var(--brand)]">��������{branch.api_key_last4}</code>
          </div>
        </div>
      </div>

      <BranchInsightCards
        totalRevenue={incomeStatement.totalRevenue}
        totalExpense={incomeStatement.totalExpense}
        netIncome={incomeStatement.netIncome}
        totalEntries={journalEntries.length}
        totalAssets={balanceSheet.totalAssets}
        layout="grid"
        emphasis="trend"
      />

      <BranchAccountingTabs
        branchName={branch.name}
        journalEntries={journalEntries}
        ledgerByAccount={ledgerByAccount}
        trialBalance={trialBalance}
        postClosingTrialBalance={postClosingTB}
        incomeStatement={incomeStatement}
        balanceSheet={balanceSheet}
        accounts={accountProjection}
        density="compact"
      />
    </div>
  );
}

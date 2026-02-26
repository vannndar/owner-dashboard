import type { Enums } from "@/lib/supabase/types";
import type { BranchAccount, BranchJournalEntry } from "@/lib/accounting/branch-workspace";

export type TransactionKind = "INFLOW" | "OUTFLOW" | "NEUTRAL";

export interface BranchTransaction {
  id: string;
  rawDate: string;
  date: string;
  referenceNo: string;
  description: string;
  entryType: Enums<"entry_type">;
  source: Enums<"entry_source">;
  category: string;
  amount: number;
  kind: TransactionKind;
  lineCount: number;
  statusLabel: "Posted";
}

export interface TransactionSummary {
  totalInflow: number;
  totalOutflow: number;
  netFlow: number;
}

function detectCategory(entry: BranchJournalEntry): string {
  if (entry.lines.length === 0) return "Tanpa kategori";

  const dominant = [...entry.lines].sort(
    (a, b) => Math.max(b.debit, b.credit) - Math.max(a.debit, a.credit)
  )[0];
  return dominant.accountName;
}

export function buildTransactionsFromJournal(
  entries: BranchJournalEntry[],
  accounts: BranchAccount[]
): BranchTransaction[] {
  const accountTypeByCode = new Map<string, Enums<"account_type">>();
  for (const account of accounts) {
    accountTypeByCode.set(account.code, account.type);
  }

  const transactions: BranchTransaction[] = [];
  for (const entry of entries) {
    if (entry.entryType !== "UMUM") continue;

    let revenueImpact = 0;
    let expenseImpact = 0;

    for (const line of entry.lines) {
      const accountType = accountTypeByCode.get(line.accountCode);
      if (accountType === "PENDAPATAN") {
        revenueImpact += line.credit - line.debit;
      } else if (accountType === "BEBAN") {
        expenseImpact += line.debit - line.credit;
      }
    }

    const net = revenueImpact - expenseImpact;
    const kind: TransactionKind = net > 0 ? "INFLOW" : net < 0 ? "OUTFLOW" : "NEUTRAL";
    const amount = Math.abs(net);

    transactions.push({
      id: entry.id,
      rawDate: entry.rawDate,
      date: entry.date,
      referenceNo: entry.referenceNo,
      description: entry.description ?? "-",
      entryType: entry.entryType,
      source: entry.source,
      category: detectCategory(entry),
      amount,
      kind,
      lineCount: entry.lines.length,
      statusLabel: "Posted",
    });
  }

  return transactions.sort((a, b) => {
    if (a.rawDate !== b.rawDate) return b.rawDate.localeCompare(a.rawDate);
    return b.referenceNo.localeCompare(a.referenceNo, undefined, { numeric: true });
  });
}

export function summarizeTransactions(transactions: BranchTransaction[]): TransactionSummary {
  return transactions.reduce(
    (acc, tx) => {
      if (tx.kind === "INFLOW") {
        acc.totalInflow += tx.amount;
      } else if (tx.kind === "OUTFLOW") {
        acc.totalOutflow += tx.amount;
      }
      acc.netFlow = acc.totalInflow - acc.totalOutflow;
      return acc;
    },
    { totalInflow: 0, totalOutflow: 0, netFlow: 0 }
  );
}

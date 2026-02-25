import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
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

function toDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatDateID(d: Date): string {
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(d.getUTCFullYear()).slice(2);
  return `${dd}/${mm}/${yy}`;
}

export const dynamic = "force-dynamic";

export default async function BranchPage({
  params,
}: {
  params: Promise<{ id: string; branchId: string }>;
}) {
  const { id, branchId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const branch = await prisma.branch.findFirst({
    where: {
      id: branchId,
      business: { id, ownerId: session.user.id },
    },
    include: {
      business: true,
      accounts: { orderBy: { code: "asc" } },
      journalEntries: {
        include: { lines: true },
        orderBy: { date: "asc" },
      },
    },
  });

  if (!branch) notFound();

  const allLines = branch.journalEntries.flatMap((e) =>
    e.lines.map((l) => ({
      ...l,
      entry: {
        date: e.date,
        referenceNo: e.referenceNo,
        entryType: e.entryType,
        description: e.description,
      },
    }))
  );

  const journalEntries = branch.journalEntries.map((e) => ({
    id: e.id,
    rawDate: toDateOnly(new Date(e.date)),
    date: formatDateID(new Date(e.date)),
    referenceNo: e.referenceNo,
    entryType: e.entryType,
    description: e.description,
    lines: e.lines.map((l) => ({
      accountCode: l.accountCode,
      accountName: l.accountName,
      ref: l.ref,
      debit: l.debit,
      credit: l.credit,
    })),
  }));

  const ledgerByAccount: Record<
    string,
    { code: string; name: string; type: string; normalBalance: string; lines: ReturnType<typeof calculateLedger> }
  > = {};
  for (const acc of branch.accounts) {
    const accLines = allLines.filter((l) => l.accountCode === acc.code);
    ledgerByAccount[acc.code] = {
      code: acc.code,
      name: acc.name,
      type: acc.type,
      normalBalance: acc.normalBalance,
      lines: calculateLedger(accLines, acc.normalBalance),
    };
  }

  const adjLines = allLines.filter((l) => l.entry.entryType === "UMUM" || l.entry.entryType === "PENYESUAIAN");
  const adjBalances = aggregateAccountBalances(adjLines, branch.accounts);
  const trialBalance = calculateTrialBalance(adjBalances);
  const incomeStatement = calculateIncomeStatement(adjBalances);
  const balanceSheet = calculateBalanceSheet(adjBalances, incomeStatement.netIncome);
  const closingBalances = aggregateAccountBalances(allLines, branch.accounts);
  const postClosingTB = calculateTrialBalance(closingBalances);

  return (
    <div className="mx-auto flex h-[calc(100vh-6.5rem)] max-w-7xl flex-col gap-3 overflow-hidden lg:h-[calc(100vh-5rem)]">
      <div className="sticky top-[4.8rem] z-10 surface-1 border border-[var(--border)] px-4 py-3 lg:top-2">
        <Link
          href={`/businesses/${id}`}
          className="mb-2 inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-strong)]"
        >
          <ArrowLeft className="h-4 w-4" /> {branch.business.name}
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-0.5 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--brand)]" />
              <h1 className="text-lg font-semibold text-[var(--text-strong)]">{branch.name}</h1>
              <Badge variant="outline" className="text-[10px]">
                {branch.isActive ? "Aktif" : "Nonaktif"}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {branch.business.name} • {branch.address ?? "Alamat belum diset"}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elev-2)] px-3 py-1.5 text-xs">
            <Key className="h-3 w-3 text-[var(--text-muted)]" />
            <span className="text-[var(--text-muted)]">API Key:</span>
            <code className="max-w-[170px] truncate text-[var(--brand)]">{branch.apiKey}</code>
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
        accounts={branch.accounts}
        density="compact"
      />
    </div>
  );
}

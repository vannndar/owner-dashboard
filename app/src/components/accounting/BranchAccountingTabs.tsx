"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { SegmentTabs } from "@/components/ui/SegmentTabs";
import { JournalTable } from "./JournalTable";
import { LedgerView } from "./LedgerView";
import { TrialBalanceTable } from "./TrialBalanceTable";
import { IncomeStatementView } from "./IncomeStatementView";
import { BalanceSheetView } from "./BalanceSheetView";
import { ChartOfAccountsTable } from "./ChartOfAccountsTable";
import type { DateFilterState } from "./DateFilter";
import type { TrialBalanceLine, IncomeStatementData, BalanceSheetData } from "@/lib/accounting/reports";
import type { LedgerLine } from "@/lib/accounting/ledger";
import type { UiDensity } from "@/lib/ui/types";
import { downloadCsv, downloadSimplePdf } from "@/lib/accounting/export";
import { ChevronDown } from "lucide-react";

interface JournalLine {
  accountCode: string;
  accountName: string;
  ref: string | null;
  debit: number;
  credit: number;
}

interface JournalEntry {
  id: string;
  rawDate: string;
  date: string;
  referenceNo: string;
  entryType: string;
  description: string | null;
  lines: JournalLine[];
}

interface LedgerAccount {
  code: string;
  name: string;
  type: string;
  normalBalance: string;
  lines: LedgerLine[];
}

interface Account {
  code: string;
  name: string;
  type: "ASET" | "LIABILITAS" | "EKUITAS" | "PENDAPATAN" | "BEBAN" | "KONTRA_ASET";
  normalBalance: string;
}

interface Props {
  branchName: string;
  journalEntries: JournalEntry[];
  ledgerByAccount: Record<string, LedgerAccount>;
  trialBalance: TrialBalanceLine[];
  postClosingTrialBalance: TrialBalanceLine[];
  incomeStatement: IncomeStatementData;
  balanceSheet: BalanceSheetData;
  accounts: Account[];
  density?: UiDensity;
}

function filterByDate<T extends { rawDate?: string }>(items: T[], dateFilter: DateFilterState): T[] {
  if (dateFilter.mode === "all") return items;

  const { from, to } = dateFilter;
  if (!from) return items;

  return items.filter((item) => {
    const raw = item.rawDate;
    if (!raw) return true;
    const dateOnly = raw.slice(0, 10);
    if (to) {
      return dateOnly >= from && dateOnly <= to;
    }
    return dateOnly === from;
  });
}

function toIDR(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function BranchAccountingTabs({
  branchName,
  journalEntries,
  ledgerByAccount,
  trialBalance,
  postClosingTrialBalance,
  incomeStatement,
  balanceSheet,
  accounts,
  density = "comfortable",
}: Props) {
  const [activeTab, setActiveTab] = useState("journal");
  const [dateFilter, setDateFilter] = useState<DateFilterState>({ mode: "all" });
  const [exportOpen, setExportOpen] = useState(false);

  const filteredJournal = useMemo(
    () => filterByDate(journalEntries, dateFilter),
    [journalEntries, dateFilter]
  );

  const filteredLedger = useMemo(() => {
    if (dateFilter.mode === "all") return ledgerByAccount;

    const result: Record<string, LedgerAccount> = {};
    for (const [code, account] of Object.entries(ledgerByAccount)) {
      const filteredLines = filterByDate(account.lines, dateFilter);
      if (filteredLines.length > 0) {
        let balance = 0;
        const rebalancedLines = filteredLines.map((line) => {
          balance += line.debit - line.credit;
          return { ...line, balance };
        });
        result[code] = { ...account, lines: rebalancedLines };
      } else {
        result[code] = { ...account, lines: [] };
      }
    }
    return result;
  }, [ledgerByAccount, dateFilter]);

  const exportCurrentCsv = () => {
    if (activeTab === "journal") {
      const rows = filteredJournal.flatMap((entry) =>
        entry.lines.map((line) => [
          entry.date,
          entry.referenceNo,
          entry.entryType,
          line.accountName,
          line.ref ?? line.accountCode,
          String(line.debit),
          String(line.credit),
          entry.description ?? "",
        ])
      );
      downloadCsv(
        `${branchName}-jurnal.csv`,
        ["Tanggal", "No Bukti", "Tipe", "Akun", "Ref", "Debit", "Kredit", "Keterangan"],
        rows
      );
      return;
    }

    if (activeTab === "ledger") {
      const rows = Object.values(filteredLedger).flatMap((account) =>
        account.lines.map((line) => [
          account.code,
          account.name,
          line.date,
          line.referenceNo,
          line.description,
          String(line.debit),
          String(line.credit),
          String(line.balance),
        ])
      );
      downloadCsv(
        `${branchName}-buku-besar.csv`,
        ["Kode", "Akun", "Tanggal", "No Bukti", "Keterangan", "Debit", "Kredit", "Saldo"],
        rows
      );
      return;
    }

    if (activeTab === "trial-balance") {
      const rows = trialBalance.map((line) => [
        line.code,
        line.name,
        line.type,
        String(line.debit),
        String(line.credit),
      ]);
      downloadCsv(
        `${branchName}-neraca-saldo.csv`,
        ["Kode", "Akun", "Kelompok", "Debit", "Kredit"],
        rows
      );
      return;
    }

    if (activeTab === "income") {
      const rows = [
        ...incomeStatement.revenues.map((item) => ["Pendapatan", item.code, item.name, String(item.amount)]),
        ...incomeStatement.expenses.map((item) => ["Beban", item.code, item.name, String(item.amount)]),
        ["Total Pendapatan", "", "", String(incomeStatement.totalRevenue)],
        ["Total Beban", "", "", String(incomeStatement.totalExpense)],
        ["Laba Bersih", "", "", String(incomeStatement.netIncome)],
      ];
      downloadCsv(`${branchName}-laba-rugi.csv`, ["Kategori", "Kode", "Nama", "Nilai"], rows);
      return;
    }

    if (activeTab === "balance") {
      const rows = [
        ...balanceSheet.assets.map((item) => [
          item.isContra ? "Aset (Kontra)" : "Aset",
          item.code,
          item.name,
          String(item.amount),
        ]),
        ...balanceSheet.liabilities.map((item) => ["Liabilitas", item.code, item.name, String(item.amount)]),
        ["Ekuitas", "311", "Modal", String(balanceSheet.equity.modal)],
        ["Ekuitas", "NET", "Laba/Rugi Berjalan", String(balanceSheet.equity.netIncome)],
        ["Ekuitas", "312", "Prive", String(balanceSheet.equity.prive)],
        ["Total Aset", "", "", String(balanceSheet.totalAssets)],
        [
          "Total Liabilitas + Ekuitas",
          "",
          "",
          String(balanceSheet.totalLiabilities + balanceSheet.equity.totalEquity),
        ],
      ];
      downloadCsv(`${branchName}-neraca.csv`, ["Kategori", "Kode", "Nama", "Nilai"], rows);
      return;
    }

    const rows = accounts.map((account) => [
      account.code,
      account.name,
      account.type,
      account.normalBalance,
    ]);
    downloadCsv(`${branchName}-daftar-akun.csv`, ["Kode", "Nama", "Kelompok", "Saldo Normal"], rows);
  };

  const exportCurrentPdf = () => {
    const title = `Laporan ${branchName} - ${activeTab}`;
    const lines: string[] = [];

    if (activeTab === "journal") {
      for (const entry of filteredJournal) {
        lines.push(`${entry.date} | ${entry.referenceNo} | ${entry.entryType}`);
        for (const line of entry.lines) {
          lines.push(
            `  - ${line.accountName} (${line.ref ?? line.accountCode}) D:${toIDR(line.debit)} K:${toIDR(line.credit)}`
          );
        }
        if (entry.description) lines.push(`    ${entry.description}`);
      }
    } else if (activeTab === "ledger") {
      for (const account of Object.values(filteredLedger)) {
        lines.push(`Akun ${account.code} - ${account.name}`);
        for (const line of account.lines) {
          lines.push(
            `${line.date} | ${line.referenceNo} | D:${toIDR(line.debit)} K:${toIDR(line.credit)} Saldo:${toIDR(line.balance)}`
          );
        }
      }
    } else if (activeTab === "trial-balance") {
      for (const row of trialBalance) {
        lines.push(`${row.code} | ${row.name} | D:${toIDR(row.debit)} K:${toIDR(row.credit)}`);
      }
      lines.push("----");
      for (const row of postClosingTrialBalance) {
        lines.push(`(Post Closing) ${row.code} | ${row.name} | D:${toIDR(row.debit)} K:${toIDR(row.credit)}`);
      }
    } else if (activeTab === "income") {
      lines.push("Pendapatan");
      for (const row of incomeStatement.revenues) {
        lines.push(`${row.code} | ${row.name} | Rp ${toIDR(row.amount)}`);
      }
      lines.push(`Total Pendapatan: Rp ${toIDR(incomeStatement.totalRevenue)}`);
      lines.push("Beban");
      for (const row of incomeStatement.expenses) {
        lines.push(`${row.code} | ${row.name} | Rp ${toIDR(row.amount)}`);
      }
      lines.push(`Total Beban: Rp ${toIDR(incomeStatement.totalExpense)}`);
      lines.push(`Laba Bersih: Rp ${toIDR(incomeStatement.netIncome)}`);
    } else if (activeTab === "balance") {
      lines.push("Aset");
      for (const row of balanceSheet.assets) {
        lines.push(`${row.code} | ${row.name} | Rp ${toIDR(row.amount)}`);
      }
      lines.push(`Total Aset: Rp ${toIDR(balanceSheet.totalAssets)}`);
      lines.push("Liabilitas");
      for (const row of balanceSheet.liabilities) {
        lines.push(`${row.code} | ${row.name} | Rp ${toIDR(row.amount)}`);
      }
      lines.push(`Total Liabilitas: Rp ${toIDR(balanceSheet.totalLiabilities)}`);
      lines.push(`Total Ekuitas: Rp ${toIDR(balanceSheet.equity.totalEquity)}`);
    } else {
      for (const account of accounts) {
        lines.push(`${account.code} | ${account.name} | ${account.type} | ${account.normalBalance}`);
      }
    }

    downloadSimplePdf(`${branchName}-${activeTab}.pdf`, title, lines);
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 flex-1 flex-col">
      <div className="sticky top-0 z-20 mb-2 border border-[var(--border)] bg-[var(--bg-elev-1)] px-2 py-2">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
          <SegmentTabs
            value={activeTab}
            onChange={setActiveTab}
            items={[
              { value: "journal", label: "Jurnal Umum" },
              { value: "ledger", label: "Buku Besar" },
              { value: "trial-balance", label: "Neraca Saldo" },
              { value: "income", label: "Laba Rugi" },
              { value: "balance", label: "Neraca" },
              { value: "accounts", label: "Daftar Akun" },
            ]}
            className="w-full"
          />
        </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((current) => !current)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--interactive-default)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
              aria-haspopup="menu"
              aria-expanded={exportOpen}
            >
              Export
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {exportOpen ? (
              <div className="absolute right-0 top-[calc(100%+0.35rem)] z-30 min-w-[130px] rounded-lg border border-[var(--border)] bg-[var(--bg-elev-1)] p-1 shadow-[var(--shadow-elev-1)]">
                <button
                  type="button"
                  onClick={() => {
                    exportCurrentCsv();
                    setExportOpen(false);
                  }}
                  className="block w-full rounded-md px-2 py-1.5 text-left text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportCurrentPdf();
                    setExportOpen(false);
                  }}
                  className="block w-full rounded-md px-2 py-1.5 text-left text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
                >
                  Export PDF
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <TabsContent
        value="journal"
        className="mt-0 min-h-0 flex-1 w-full data-[state=active]:flex data-[state=active]:flex-col animate-in slide-in-from-bottom-1 fade-in duration-150"
      >
        <JournalTable
          entries={filteredJournal}
          branchName={branchName}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
          density={density}
        />
      </TabsContent>

      <TabsContent
        value="ledger"
        className="mt-0 min-h-0 flex-1 w-full data-[state=active]:flex data-[state=active]:flex-col animate-in slide-in-from-bottom-1 fade-in duration-150"
      >
        <LedgerView accounts={accounts} ledgerByAccount={filteredLedger} branchName={branchName} density={density} />
      </TabsContent>

      <TabsContent
        value="trial-balance"
        className="mt-0 min-h-0 flex-1 w-full data-[state=active]:flex data-[state=active]:flex-col animate-in slide-in-from-bottom-1 fade-in duration-150"
      >
        <TrialBalanceTable
          adjusted={trialBalance}
          postClosing={postClosingTrialBalance}
          branchName={branchName}
          density={density}
        />
      </TabsContent>

      <TabsContent
        value="income"
        className="mt-0 min-h-0 flex-1 w-full data-[state=active]:flex data-[state=active]:flex-col animate-in slide-in-from-bottom-1 fade-in duration-150"
      >
        <IncomeStatementView data={incomeStatement} branchName={branchName} />
      </TabsContent>

      <TabsContent
        value="balance"
        className="mt-0 min-h-0 flex-1 w-full data-[state=active]:flex data-[state=active]:flex-col animate-in slide-in-from-bottom-1 fade-in duration-150"
      >
        <BalanceSheetView data={balanceSheet} branchName={branchName} />
      </TabsContent>

      <TabsContent
        value="accounts"
        className="mt-0 min-h-0 flex-1 w-full data-[state=active]:flex data-[state=active]:flex-col animate-in slide-in-from-bottom-1 fade-in duration-150"
      >
        <ChartOfAccountsTable accounts={accounts} branchName={branchName} />
      </TabsContent>
    </Tabs>
  );
}

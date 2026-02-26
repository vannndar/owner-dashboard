"use client";

import { downloadCsv, downloadSimplePdf } from "@/lib/accounting/export";
import { Button } from "@/components/ui/button";
import type { TrialBalanceLine, IncomeStatementData, BalanceSheetData } from "@/lib/accounting/reports";

type ReportView = "income" | "balance" | "trial-balance";

interface ReportExportButtonsProps {
  branchName: string;
  reportView: ReportView;
  trialBalance: TrialBalanceLine[];
  postClosingTrialBalance: TrialBalanceLine[];
  incomeStatement: IncomeStatementData;
  balanceSheet: BalanceSheetData;
}

function toIDR(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function ReportExportButtons({
  branchName,
  reportView,
  trialBalance,
  postClosingTrialBalance,
  incomeStatement,
  balanceSheet,
}: ReportExportButtonsProps) {
  const exportCsv = () => {
    if (reportView === "income") {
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

    if (reportView === "balance") {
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

    const rows = [
      ...trialBalance.map((line) => [line.code, line.name, line.type, String(line.debit), String(line.credit), "Adjusted"]),
      ...postClosingTrialBalance.map((line) => [
        line.code,
        line.name,
        line.type,
        String(line.debit),
        String(line.credit),
        "Post Closing",
      ]),
    ];
    downloadCsv(
      `${branchName}-neraca-saldo.csv`,
      ["Kode", "Akun", "Kelompok", "Debit", "Kredit", "Jenis"],
      rows
    );
  };

  const exportPdf = () => {
    if (reportView === "income") {
      const lines = [
        "Pendapatan",
        ...incomeStatement.revenues.map((item) => `${item.code} | ${item.name} | Rp ${toIDR(item.amount)}`),
        `Total Pendapatan: Rp ${toIDR(incomeStatement.totalRevenue)}`,
        "Beban",
        ...incomeStatement.expenses.map((item) => `${item.code} | ${item.name} | Rp ${toIDR(item.amount)}`),
        `Total Beban: Rp ${toIDR(incomeStatement.totalExpense)}`,
        `Laba Bersih: Rp ${toIDR(incomeStatement.netIncome)}`,
      ];
      downloadSimplePdf(`${branchName}-laba-rugi.pdf`, `Laporan Laba Rugi - ${branchName}`, lines);
      return;
    }

    if (reportView === "balance") {
      const lines = [
        "Aset",
        ...balanceSheet.assets.map((item) => `${item.code} | ${item.name} | Rp ${toIDR(item.amount)}`),
        `Total Aset: Rp ${toIDR(balanceSheet.totalAssets)}`,
        "Liabilitas",
        ...balanceSheet.liabilities.map((item) => `${item.code} | ${item.name} | Rp ${toIDR(item.amount)}`),
        `Total Liabilitas: Rp ${toIDR(balanceSheet.totalLiabilities)}`,
        `Total Ekuitas: Rp ${toIDR(balanceSheet.equity.totalEquity)}`,
      ];
      downloadSimplePdf(`${branchName}-neraca.pdf`, `Laporan Neraca - ${branchName}`, lines);
      return;
    }

    const lines = [
      "Neraca Saldo (Adjusted)",
      ...trialBalance.map((line) => `${line.code} | ${line.name} | D:${toIDR(line.debit)} K:${toIDR(line.credit)}`),
      "Neraca Saldo (Post Closing)",
      ...postClosingTrialBalance.map(
        (line) => `${line.code} | ${line.name} | D:${toIDR(line.debit)} K:${toIDR(line.credit)}`
      ),
    ];
    downloadSimplePdf(`${branchName}-neraca-saldo.pdf`, `Neraca Saldo - ${branchName}`, lines);
  };

  return (
    <div className="flex items-center gap-2">
      <Button type="button" size="sm" variant="outline" onClick={exportCsv}>
        Export CSV
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={exportPdf}>
        Export PDF
      </Button>
    </div>
  );
}

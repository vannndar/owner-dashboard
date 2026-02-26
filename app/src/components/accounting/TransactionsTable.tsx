"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToneText } from "@/components/ui/ToneText";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDynamicPagination } from "@/components/accounting/useDynamicPagination";
import { downloadCsv, downloadSimplePdf } from "@/lib/accounting/export";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { BranchTransaction, TransactionKind, TransactionSummary } from "@/lib/accounting/transactions";

interface TransactionsTableProps {
  transactions: BranchTransaction[];
  branchName: string;
  summary: TransactionSummary;
}

const kindOptions: Array<{ value: "ALL" | TransactionKind; label: string }> = [
  { value: "ALL", label: "Semua Arus" },
  { value: "INFLOW", label: "Inflow" },
  { value: "OUTFLOW", label: "Outflow" },
  { value: "NEUTRAL", label: "Netral" },
];

const sourceOptions = [
  { value: "ALL", label: "Semua Sumber" },
  { value: "SYNC", label: "Sync" },
  { value: "MANUAL", label: "Manual" },
] as const;

export function TransactionsTable({ transactions, branchName, summary }: TransactionsTableProps) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"ALL" | TransactionKind>("ALL");
  const [source, setSource] = useState<"ALL" | "SYNC" | "MANUAL">("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (kind !== "ALL" && tx.kind !== kind) return false;
      if (source !== "ALL" && tx.source !== source) return false;
      if (fromDate && tx.rawDate < fromDate) return false;
      if (toDate && tx.rawDate > toDate) return false;
      if (!keyword) return true;

      return (
        tx.referenceNo.toLowerCase().includes(keyword) ||
        tx.description.toLowerCase().includes(keyword) ||
        tx.category.toLowerCase().includes(keyword)
      );
    });
  }, [transactions, search, kind, source, fromDate, toDate]);

  const rowHeight = 40;
  const {
    containerRef,
    page,
    setPage,
    totalPages,
    start,
    end,
    pagedData,
  } = useDynamicPagination(filtered, {
    dynamic: true,
    rowHeight,
    headerHeight: 0,
    buffer: 2,
  });

  const exportCsv = () => {
    downloadCsv(
      `${branchName}-transactions.csv`,
      ["Tanggal", "Referensi", "Deskripsi", "Kategori", "Sumber", "Status", "Jumlah", "Arus"],
      filtered.map((tx) => [
        tx.date,
        tx.referenceNo,
        tx.description,
        tx.category,
        tx.source,
        tx.statusLabel,
        String(tx.amount),
        tx.kind,
      ])
    );
  };

  const exportPdf = () => {
    downloadSimplePdf(
      `${branchName}-transactions.pdf`,
      `Transaksi ${branchName}`,
      filtered.map((tx) => {
        const sign = tx.kind === "OUTFLOW" ? "-" : tx.kind === "INFLOW" ? "+" : "";
        return `${tx.date} | ${tx.referenceNo} | ${tx.category} | ${sign}Rp ${formatIDRFull(tx.amount)} | ${tx.source}`;
      })
    );
  };

  return (
    <Card className="surface-1 flex h-full flex-col overflow-hidden border-[var(--border)]">
      <CardHeader className="flex-shrink-0 pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-strong)]">Daftar Transaksi</h2>
            <ToneText as="p" className="mt-0.5 text-xs">
              {branchName} - {filtered.length} transaksi
            </ToneText>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <StatusBadge tone="positive" size="sm">
                Inflow Rp {formatIDRFull(summary.totalInflow)}
              </StatusBadge>
              <StatusBadge tone="negative" size="sm">
                Outflow Rp {formatIDRFull(summary.totalOutflow)}
              </StatusBadge>
              <StatusBadge tone={summary.netFlow >= 0 ? "info" : "warning"} size="sm">
                Net {summary.netFlow >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(summary.netFlow))}
              </StatusBadge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-lg border border-[var(--border)] bg-[var(--interactive-default)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={exportPdf}
              className="rounded-lg border border-[var(--border)] bg-[var(--interactive-default)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
            >
              Export PDF
            </button>
          </div>
        </div>

        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-5">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari referensi/deskripsi/kategori..."
            className="h-8 bg-[var(--interactive-default)] text-xs xl:col-span-2"
            aria-label="Cari transaksi"
          />
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as "ALL" | TransactionKind)}
            className="h-8 rounded-md border border-[var(--border)] bg-[var(--interactive-default)] px-2 text-xs text-[var(--text-strong)]"
          >
            {kindOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={source}
            onChange={(event) => setSource(event.target.value as "ALL" | "SYNC" | "MANUAL")}
            className="h-8 rounded-md border border-[var(--border)] bg-[var(--interactive-default)] px-2 text-xs text-[var(--text-strong)]"
          >
            {sourceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-8 bg-[var(--interactive-default)] text-xs"
              aria-label="Tanggal dari"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="h-8 bg-[var(--interactive-default)] text-xs"
              aria-label="Tanggal sampai"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col p-0 pt-0">
        {filtered.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada transaksi pada filter ini
          </ToneText>
        ) : (
          <>
            <div ref={containerRef} className="flex min-h-0 flex-1 overflow-hidden">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-1)]">
                    <th className="h-10 w-24 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Tanggal
                    </th>
                    <th className="h-10 w-36 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Referensi
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Deskripsi
                    </th>
                    <th className="h-10 w-36 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Kategori
                    </th>
                    <th className="h-10 w-20 px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Sumber
                    </th>
                    <th className="h-10 w-20 px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Status
                    </th>
                    <th className="h-10 w-36 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Jumlah
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagedData.map((tx, index) => {
                    const sign = tx.kind === "OUTFLOW" ? "-" : tx.kind === "INFLOW" ? "+" : "";
                    return (
                      <tr
                        key={tx.id}
                        className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${
                          index % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.6)]" : ""
                        }`}
                        style={{ height: rowHeight }}
                      >
                        <td className="px-4 text-xs text-[var(--text-muted)]">{tx.date}</td>
                        <td className="px-4 font-mono text-xs text-[var(--text-strong)]">{tx.referenceNo}</td>
                        <td className="max-w-0 truncate px-4 text-xs text-[var(--text-muted)]">
                          {tx.description}
                        </td>
                        <td className="max-w-0 truncate px-4 text-xs text-[var(--text-muted)]">{tx.category}</td>
                        <td className="px-4 text-center">
                          <StatusBadge tone={tx.source === "SYNC" ? "info" : "warning"} size="sm">
                            {tx.source}
                          </StatusBadge>
                        </td>
                        <td className="px-4 text-center">
                          <StatusBadge tone="positive" size="sm">
                            {tx.statusLabel}
                          </StatusBadge>
                        </td>
                        <td
                          className={`px-4 text-right font-mono text-xs font-semibold tabular-nums ${
                            tx.kind === "INFLOW"
                              ? "tone-positive"
                              : tx.kind === "OUTFLOW"
                                ? "tone-negative"
                                : "text-[var(--text-muted)]"
                          }`}
                        >
                          {sign}Rp {formatIDRFull(tx.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-shrink-0 items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-2">
              <ToneText as="p" className="text-xs">
                Menampilkan {start + 1}-{Math.min(end, filtered.length)} dari {filtered.length} baris
              </ToneText>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                  disabled={page === 1}
                  className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4 text-[var(--text-muted)]" />
                </button>
                <span className="px-2 text-xs text-[var(--text-muted)]">
                  {page}/{totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((currentPage) => Math.min(totalPages, currentPage + 1))}
                  disabled={page === totalPages}
                  className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                </button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

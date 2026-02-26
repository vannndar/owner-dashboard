"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { BalanceSheetData } from "@/lib/accounting/reports";
import { ToneText } from "@/components/ui/ToneText";
import { useDynamicPagination } from "@/components/accounting/useDynamicPagination";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  data: BalanceSheetData;
  branchName: string;
}

type BalanceRow = {
  id: string;
  group: "ASET" | "LIABILITAS" | "EKUITAS";
  label: string;
  amount: number;
  isContra?: boolean;
};

export function BalanceSheetView({ data, branchName }: Props) {
  const now = new Date();
  const dateLabel = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  const isBalanced = Math.abs(data.totalAssets - (data.totalLiabilities + data.equity.totalEquity)) < 1;

  const rows: BalanceRow[] = [
    ...data.assets.map((item) => ({
      id: `asset-${item.code}`,
      group: "ASET" as const,
      label: item.isContra ? `(Kontra) ${item.name}` : item.name,
      amount: item.amount,
      isContra: item.isContra,
    })),
    ...data.liabilities.map((item) => ({
      id: `liab-${item.code}`,
      group: "LIABILITAS" as const,
      label: item.name,
      amount: item.amount,
    })),
    {
      id: "eq-modal",
      group: "EKUITAS",
      label: "Modal",
      amount: data.equity.modal,
    },
    {
      id: "eq-net",
      group: "EKUITAS",
      label: data.equity.netIncome >= 0 ? "Laba Bersih Berjalan" : "Rugi Bersih Berjalan",
      amount: data.equity.netIncome,
    },
    {
      id: "eq-prive",
      group: "EKUITAS",
      label: "Prive",
      amount: -Math.abs(data.equity.prive),
    },
  ];

  const rowHeight = 36;
  const { containerRef, page, setPage, totalPages, start, end, pagedData } = useDynamicPagination(rows, {
    dynamic: true,
    rowHeight,
    headerHeight: 0,
    buffer: 120,
    minRows: 4,
  });

  return (
    <Card className="surface-1 flex h-full min-h-0 flex-col overflow-hidden border-[var(--border)]">
      <CardContent className="flex min-h-0 flex-1 flex-col p-0">
        <div className="border-b border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-3 text-center">
          <h2 className="text-sm font-bold text-[var(--text-strong)]">{branchName}</h2>
          <ToneText as="p" className="mt-0.5 text-xs font-medium">
            Laporan Posisi Keuangan (Neraca)
          </ToneText>
          <ToneText as="p" className="mt-0.5 text-[11px]">
            Per {dateLabel}
          </ToneText>
        </div>

        {rows.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada data neraca
          </ToneText>
        ) : (
          <div ref={containerRef} className="min-h-0 flex-1 overflow-hidden">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-2)]">
                  <th className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Akun
                  </th>
                  <th className="w-44 px-4 py-2 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Nilai
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedData.map((row, index) => {
                  const toneClass =
                    row.group === "ASET"
                      ? row.isContra
                        ? "tone-negative"
                        : "tone-info"
                      : row.group === "LIABILITAS"
                        ? "tone-warning"
                        : row.amount >= 0
                          ? "tone-positive"
                          : "tone-negative";

                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${
                        index % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.5)]" : ""
                      }`}
                      style={{ height: rowHeight }}
                    >
                      <td className="truncate px-4 text-xs text-[var(--text-muted)]">
                        <span className="mr-2 rounded-md bg-[var(--bg-elev-2)] px-1.5 py-0.5 text-[10px] text-[var(--text-soft)]">
                          {row.group}
                        </span>
                        {row.label}
                      </td>
                      <td className={`px-4 text-right font-mono text-xs tabular-nums ${toneClass}`}>
                        {row.amount < 0 ? "-" : ""}Rp {formatIDRFull(Math.abs(row.amount))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-1 gap-1 border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-2 text-xs md:grid-cols-3">
          <p className="font-medium text-[var(--text-muted)]">
            Total Aset: <span className="font-mono">Rp {formatIDRFull(data.totalAssets)}</span>
          </p>
          <p className="font-medium text-[var(--text-muted)]">
            Total Liabilitas: <span className="font-mono">Rp {formatIDRFull(data.totalLiabilities)}</span>
          </p>
          <p className="font-medium text-[var(--text-muted)]">
            Total Ekuitas: <span className="font-mono">Rp {formatIDRFull(data.equity.totalEquity)}</span>
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-1.5">
          <ToneText as="p" className={`text-xs ${isBalanced ? "tone-positive" : "tone-negative"}`}>
            {isBalanced
              ? "Seimbang: Total Aset = Total Liabilitas + Ekuitas"
              : "Belum seimbang: cek transaksi jurnal"}
          </ToneText>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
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
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page === totalPages}
              className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
          </div>
        </div>
        <div className="border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-1.5">
          <ToneText as="p" className="text-xs">
            Menampilkan {start + 1}-{Math.min(end, rows.length)} dari {rows.length} baris
          </ToneText>
        </div>
      </CardContent>
    </Card>
  );
}

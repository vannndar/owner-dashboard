"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { IncomeStatementData } from "@/lib/accounting/reports";
import { ToneText } from "@/components/ui/ToneText";
import { useDynamicPagination } from "@/components/accounting/useDynamicPagination";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  data: IncomeStatementData;
  branchName: string;
}

type DetailRow = {
  id: string;
  section: "Pendapatan" | "Beban";
  label: string;
  amount: number;
};

export function IncomeStatementView({ data, branchName }: Props) {
  const now = new Date();
  const periodLabel = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });

  const rows: DetailRow[] = [
    ...data.revenues.map((item) => ({
      id: `rev-${item.code}`,
      section: "Pendapatan" as const,
      label: item.name,
      amount: item.amount,
    })),
    ...data.expenses.map((item) => ({
      id: `exp-${item.code}`,
      section: "Beban" as const,
      label: item.name,
      amount: item.amount,
    })),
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
            Laporan Laba Rugi
          </ToneText>
          <ToneText as="p" className="mt-0.5 text-[11px]">
            Periode berakhir {periodLabel}
          </ToneText>
        </div>

        {rows.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada data pendapatan atau beban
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
                {pagedData.map((row, index) => (
                  <tr
                    key={row.id}
                    className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${
                      index % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.5)]" : ""
                    }`}
                    style={{ height: rowHeight }}
                  >
                    <td className="truncate px-4 text-xs text-[var(--text-muted)]">
                      <span className="mr-2 rounded-md bg-[var(--bg-elev-2)] px-1.5 py-0.5 text-[10px] text-[var(--text-soft)]">
                        {row.section}
                      </span>
                      {row.label}
                    </td>
                    <td className={`px-4 text-right font-mono text-xs tabular-nums ${row.section === "Pendapatan" ? "tone-positive" : "tone-negative"}`}>
                      Rp {formatIDRFull(Math.abs(row.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-1 gap-1 border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-2 text-xs md:grid-cols-3">
          <p className="font-medium text-[var(--text-muted)]">
            Total Pendapatan: <span className="font-mono tone-positive">Rp {formatIDRFull(data.totalRevenue)}</span>
          </p>
          <p className="font-medium text-[var(--text-muted)]">
            Total Beban: <span className="font-mono tone-negative">Rp {formatIDRFull(data.totalExpense)}</span>
          </p>
          <p className={`font-medium ${data.netIncome >= 0 ? "tone-positive" : "tone-negative"}`}>
            {data.netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih"}:{" "}
            <span className="font-mono">Rp {formatIDRFull(Math.abs(data.netIncome))}</span>
          </p>
        </div>

        {rows.length > 0 ? (
          <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-1.5">
            <ToneText as="p" className="text-xs">
              Menampilkan {start + 1}-{Math.min(end, rows.length)} dari {rows.length} baris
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
        ) : null}
      </CardContent>
    </Card>
  );
}

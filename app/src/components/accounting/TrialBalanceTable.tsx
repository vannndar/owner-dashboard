"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { TrialBalanceLine } from "@/lib/accounting/reports";
import { CheckCircle, XCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { useDynamicPagination } from "./useDynamicPagination";
import type { UiDensity } from "@/lib/ui/types";
import { SegmentTabs } from "@/components/ui/SegmentTabs";
import { ToneText } from "@/components/ui/ToneText";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ACCOUNT_LABELS, ACCOUNT_TONE_MAP } from "@/lib/ui/account-tones";

interface Props {
  adjusted: TrialBalanceLine[];
  postClosing: TrialBalanceLine[];
  branchName: string;
  density?: UiDensity;
}

export function TrialBalanceTable({ adjusted, postClosing, branchName, density = "comfortable" }: Props) {
  const [view, setView] = useState<"adjusted" | "postclosing">("adjusted");
  const data = view === "adjusted" ? adjusted : postClosing;
  const rowPadding = density === "compact" ? "py-1.5" : "py-2.5";
  const rowHeight = density === "compact" ? 35 : 40;

  const totalDebit = data.reduce((s, l) => s + l.debit, 0);
  const totalCredit = data.reduce((s, l) => s + l.credit, 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 1;

  const {
    containerRef,
    page,
    setPage,
    totalPages,
    start,
    end,
    pagedData: pagedLines,
  } = useDynamicPagination(data, {
    dynamic: true,
    rowHeight,
    headerHeight: 0,
    buffer: 70,
    minRows: 4,
  });

  return (
    <Card className="surface-1 flex h-full flex-col overflow-hidden border-[var(--border)]">
      <CardHeader className="flex-shrink-0 pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-strong)]">Neraca Saldo</h2>
              <ToneText as="p" className="mt-0.5 text-xs">
                {branchName}
              </ToneText>
            </div>
            <StatusBadge tone={isBalanced ? "positive" : "negative"} size="sm" className="gap-1">
              {isBalanced ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
              {isBalanced ? "Seimbang" : "Tidak Seimbang"}
            </StatusBadge>
          </div>
          <SegmentTabs
            value={view}
            onChange={(v) => setView(v as "adjusted" | "postclosing")}
            items={[
              { value: "adjusted", label: "Setelah Penyesuaian" },
              { value: "postclosing", label: "Setelah Penutupan" },
            ]}
            tone="brand"
            className="w-auto min-w-[280px]"
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col p-0 pt-0">
        {data.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada data
          </ToneText>
        ) : (
          <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-1)]">
                  <th className="w-16 px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kode</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Nama Akun</th>
                  <th className="w-24 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kelompok</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Debit</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kredit</th>
                </tr>
              </thead>
              <tbody>
                {pagedLines.map((line, i) => (
                  <tr
                    key={line.code}
                    className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${i % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.6)]" : ""}`}
                    style={{ height: rowHeight }}
                  >
                    <td className={`px-4 text-right font-mono text-xs text-[var(--text-muted)] ${rowPadding}`}>{line.code}</td>
                    <td className={`px-4 text-[var(--text-strong)] ${rowPadding}`}>{line.name}</td>
                    <td className={`px-4 ${rowPadding}`}>
                      <StatusBadge tone={ACCOUNT_TONE_MAP[line.type as keyof typeof ACCOUNT_TONE_MAP] ?? "muted"} size="sm">
                        {ACCOUNT_LABELS[line.type as keyof typeof ACCOUNT_LABELS] ?? line.type}
                      </StatusBadge>
                    </td>
                    <td className={`px-4 text-right font-mono tabular-nums whitespace-nowrap tone-positive ${rowPadding}`}>
                      {line.debit > 0 ? formatIDRFull(line.debit) : ""}
                    </td>
                    <td className={`px-4 text-right font-mono tabular-nums whitespace-nowrap tone-info ${rowPadding}`}>
                      {line.credit > 0 ? formatIDRFull(line.credit) : ""}
                    </td>
                  </tr>
                ))}
                {page === totalPages ? (
                  <tr className="h-11 border-t-2 border-[var(--border)] bg-[var(--bg-elev-2)] font-bold">
                    <td colSpan={3} className="px-4 text-sm text-[var(--text-muted)]">Total</td>
                    <td className="px-4 text-right font-mono text-xs tabular-nums text-[var(--text-strong)]">{formatIDRFull(totalDebit)}</td>
                    <td className="px-4 text-right font-mono text-xs tabular-nums text-[var(--text-strong)]">{formatIDRFull(totalCredit)}</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-shrink-0 items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-2">
          <ToneText as="p" className="text-xs">
            Menampilkan {start + 1}-{Math.min(end, data.length)} dari {data.length} baris akun
          </ToneText>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .reduce<(number | "...")[]>((acc, p, idx, arr) => {
                if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("...");
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === "..." ? (
                  <span key={`dots-${i}`} className="px-1 text-xs text-[var(--text-soft)]">...</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p as number)}
                    className={`h-7 min-w-[28px] rounded-md text-xs font-medium transition-colors ${page === p ? "bg-[var(--interactive-active)] text-[var(--brand-strong)] border border-[var(--border)]" : "text-[var(--text-muted)] hover:bg-[var(--interactive-hover)]"}`}
                  >
                    {p}
                  </button>
                )
              )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

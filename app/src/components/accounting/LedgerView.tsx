"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatIDR, formatIDRFull } from "@/lib/accounting/ledger";
import type { LedgerLine } from "@/lib/accounting/ledger";
import { useDynamicPagination } from "./useDynamicPagination";
import type { UiDensity } from "@/lib/ui/types";
import { ToneText } from "@/components/ui/ToneText";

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
}

interface Props {
  accounts: Account[];
  ledgerByAccount: Record<string, LedgerAccount>;
  branchName: string;
  density?: UiDensity;
}

export function LedgerView({ accounts, ledgerByAccount, branchName, density = "comfortable" }: Props) {
  const availableCodes = accounts.filter((a) => ledgerByAccount[a.code]?.lines.length > 0);
  const [selectedCode, setSelectedCode] = useState(availableCodes[0]?.code ?? "");

  const ledger = ledgerByAccount[selectedCode];
  const lines = ledger?.lines ?? [];
  const rowHeight = density === "compact" ? 36 : 41;

  const {
    containerRef,
    page,
    setPage,
    totalPages,
    start,
    end,
    pagedData: pagedLines,
  } = useDynamicPagination(lines, {
    dynamic: true,
    rowHeight,
    headerHeight: 41,
    buffer: 2,
  });

  return (
    <Card className="surface-1 flex h-full flex-col overflow-hidden border-[var(--border)]">
      <CardHeader className="flex-shrink-0 pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-strong)]">Buku Besar</h2>
            <ToneText as="p" className="mt-0.5 text-xs">
              {branchName} - Format kartu akun
            </ToneText>
          </div>
          <select
            value={selectedCode}
            onChange={(e) => setSelectedCode(e.target.value)}
            className="min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--interactive-default)] px-3 py-2 text-sm text-[var(--text-strong)] focus:border-[var(--brand)] focus:outline-none"
          >
            {availableCodes.length === 0 ? (
              <option>-- Belum ada akun --</option>
            ) : (
              availableCodes.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} - {a.name}
                </option>
              ))
            )}
          </select>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col p-0 pt-0">
        {!ledger || ledger.lines.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            {availableCodes.length === 0 ? "Belum ada data transaksi" : "Tidak ada transaksi untuk akun ini"}
          </ToneText>
        ) : (
          <>
            <div className="flex flex-shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text-strong)]">
                  Akun {ledger.code} - {ledger.name}
                </p>
                <ToneText as="p" className="text-xs">
                  {ledger.type} - Saldo Normal: {ledger.normalBalance}
                </ToneText>
              </div>
              <div className="text-right">
                <ToneText as="p" className="text-xs">Saldo Akhir</ToneText>
                <p className={`text-base font-bold ${ledger.lines[ledger.lines.length - 1]?.balance >= 0 ? "text-[var(--text-strong)]" : "tone-negative"}`}>
                  Rp {formatIDRFull(Math.abs(ledger.lines[ledger.lines.length - 1]?.balance ?? 0))}
                </p>
              </div>
            </div>

            <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-1)]">
                    <th className="h-10 w-24 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Tanggal</th>
                    <th className="h-10 w-36 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">No Bukti</th>
                    <th className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Keterangan</th>
                    <th className="h-10 w-32 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Debit</th>
                    <th className="h-10 w-32 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kredit</th>
                    <th className="h-10 w-36 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedLines.map((line, i) => (
                    <tr
                      key={i}
                      className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${i % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.6)]" : ""}`}
                      style={{ height: rowHeight }}
                    >
                      <td className="truncate whitespace-nowrap px-4 text-xs text-[var(--text-muted)]">{line.date}</td>
                      <td className="truncate whitespace-nowrap px-4 font-mono text-xs text-[var(--text-strong)]">{line.referenceNo}</td>
                      <td className="truncate px-4 text-xs text-[var(--text-muted)]">{line.description || "-"}</td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs tabular-nums tone-positive">{line.debit > 0 ? formatIDR(line.debit) : ""}</td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs tabular-nums tone-info">{line.credit > 0 ? formatIDR(line.credit) : ""}</td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs font-medium tabular-nums text-[var(--text-strong)]">{formatIDRFull(line.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-shrink-0 items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-2">
              <ToneText as="p" className="text-xs">
                Menampilkan {start + 1}-{Math.min(end, lines.length)} dari {lines.length} baris ledger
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
                        className={`h-7 min-w-[28px] rounded-md text-xs font-medium transition-colors ${page === p ? "border border-[var(--border)] bg-[var(--interactive-active)] text-[var(--brand-strong)]" : "text-[var(--text-muted)] hover:bg-[var(--interactive-hover)]"}`}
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
          </>
        )}
      </CardContent>
    </Card>
  );
}

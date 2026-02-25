"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { formatIDR } from "@/lib/accounting/ledger";
import { useDynamicPagination } from "./useDynamicPagination";
import { DateFilter, type DateFilterState } from "./DateFilter";
import type { UiDensity } from "@/lib/ui/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToneText } from "@/components/ui/ToneText";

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

type SortField = "date" | "referenceNo";
type SortDir = "asc" | "desc";

const ENTRY_TYPE_LABELS: Record<string, string> = {
  UMUM: "Umum",
  PENYESUAIAN: "Penyesuaian",
  PENUTUP: "Penutup",
};

const ENTRY_TYPE_TONE: Record<string, "brand" | "warning" | "info"> = {
  UMUM: "brand",
  PENYESUAIAN: "warning",
  PENUTUP: "info",
};

function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-[var(--border)] bg-[var(--interactive-active)] text-[var(--brand-strong)]" : "border-[var(--border)] bg-[var(--interactive-default)] text-[var(--text-muted)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"}`}
    >
      {label}
    </button>
  );
}

export function JournalTable({
  entries,
  branchName,
  dateFilter,
  onDateFilterChange,
  density = "comfortable",
}: {
  entries: JournalEntry[];
  branchName: string;
  dateFilter: DateFilterState;
  onDateFilterChange: (state: DateFilterState) => void;
  density?: UiDensity;
}) {
  const [filter, setFilter] = useState<string>("SEMUA");
  const [sortBy, setSortBy] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const filters = ["SEMUA", "UMUM", "PENYESUAIAN", "PENUTUP"];
  const filtered = filter === "SEMUA" ? entries : entries.filter((e) => e.entryType === filter);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "date") cmp = new Date(a.rawDate).getTime() - new Date(b.rawDate).getTime();
      else cmp = a.referenceNo.localeCompare(b.referenceNo, undefined, { numeric: true });
      return sortDir === "desc" ? -cmp : cmp;
    });
    return arr;
  }, [filtered, sortBy, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(field);
      setSortDir("asc");
    }
  };

  const flatRows = sorted.flatMap((entry, ei) => entry.lines.map((line, li) => ({ entry, line, ei, li })));
  const rowHeight = density === "compact" ? 36 : 41;
  const { containerRef, page, setPage, totalPages, start, end, pagedData } = useDynamicPagination(flatRows, {
    dynamic: true,
    rowHeight,
    headerHeight: 41,
    buffer: 2,
  });

  return (
    <Card className="surface-1 flex h-full flex-col overflow-hidden border-[var(--border)]">
      <CardHeader className="flex-shrink-0 pb-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-strong)]">Jurnal Umum</h2>
            <ToneText as="p" className="mt-0.5 text-xs">
              {branchName} - {filtered.length} entri
            </ToneText>
          </div>
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <FilterPill key={f} label={f === "SEMUA" ? "Semua" : ENTRY_TYPE_LABELS[f]} active={filter === f} onClick={() => setFilter(f)} />
            ))}
          </div>
        </div>
        <div className="mt-2">
          <DateFilter value={dateFilter} onChange={onDateFilterChange} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col p-0 pt-0">
        {filtered.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada data jurnal
          </ToneText>
        ) : (
          <>
            <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden">
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-1)]">
                    <th
                      onClick={() => toggleSort("date")}
                      className="h-10 w-24 cursor-pointer select-none px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:text-[var(--brand)]"
                    >
                      <span className="flex items-center gap-1">
                        Tanggal
                        {sortBy === "date" ? sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}
                      </span>
                    </th>
                    <th
                      onClick={() => toggleSort("referenceNo")}
                      className="h-10 w-40 cursor-pointer select-none px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:text-[var(--brand)]"
                    >
                      <span className="flex items-center gap-1">
                        No Bukti
                        {sortBy === "referenceNo" ? sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}
                      </span>
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Nama Akun</th>
                    <th className="h-10 w-20 px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Ref</th>
                    <th className="h-10 w-32 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Debit</th>
                    <th className="h-10 w-32 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kredit</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedData.map(({ entry, line, ei, li }) => (
                    <tr
                      key={`${entry.id}-${li}`}
                      className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${ei % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.6)]" : ""}`}
                      style={{ height: rowHeight }}
                    >
                      <td className="truncate whitespace-nowrap px-4 text-xs text-[var(--text-muted)]">{li === 0 ? entry.date : ""}</td>
                      <td className="truncate whitespace-nowrap px-4">
                        {li === 0 ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[var(--text-strong)]">{entry.referenceNo}</span>
                            <StatusBadge tone={ENTRY_TYPE_TONE[entry.entryType] ?? "muted"} size="sm">
                              {ENTRY_TYPE_LABELS[entry.entryType] ?? entry.entryType}
                            </StatusBadge>
                          </div>
                        ) : (
                          ""
                        )}
                      </td>
                      <td className="max-w-0 truncate px-4">
                        <div className="truncate">
                          <span className={`block truncate text-xs ${line.debit > 0 ? "font-medium text-[var(--text-strong)]" : "pl-4 text-[var(--text-muted)]"}`}>
                            {line.accountName}
                            {li === 0 && entry.description ? <span className="ml-2 text-[10px] font-normal text-[var(--text-soft)]">- {entry.description}</span> : null}
                          </span>
                        </div>
                      </td>
                      <td className="truncate px-4 text-center font-mono text-xs text-[var(--text-muted)]">{line.ref ?? line.accountCode}</td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs tabular-nums tone-positive">{line.debit > 0 ? formatIDR(line.debit) : ""}</td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs tabular-nums tone-info">{line.credit > 0 ? formatIDR(line.credit) : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-shrink-0 items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-2">
              <ToneText as="p" className="text-xs">
                Menampilkan {start + 1}-{Math.min(end, flatRows.length)} dari {flatRows.length} baris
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

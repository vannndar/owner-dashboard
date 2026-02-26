"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { formatIDR } from "@/lib/accounting/ledger";
import { useDynamicPagination } from "./useDynamicPagination";
import { DateFilter, type DateFilterState } from "./DateFilter";
import type { UiDensity } from "@/lib/ui/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToneText } from "@/components/ui/ToneText";
import { Input } from "@/components/ui/input";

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
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        active
          ? "border-[var(--border)] bg-[var(--interactive-active)] text-[var(--brand-strong)]"
          : "border-[var(--border)] bg-[var(--interactive-default)] text-[var(--text-muted)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
      }`}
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
  actions,
  summaryBadges,
  density = "comfortable",
}: {
  entries: JournalEntry[];
  branchName: string;
  dateFilter: DateFilterState;
  onDateFilterChange: (state: DateFilterState) => void;
  actions?: React.ReactNode;
  summaryBadges?: React.ReactNode;
  density?: UiDensity;
}) {
  const [filter, setFilter] = useState<string>("SEMUA");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const filters = ["SEMUA", "UMUM", "PENYESUAIAN", "PENUTUP"];
  const byType = filter === "SEMUA" ? entries : entries.filter((entry) => entry.entryType === filter);

  const bySearch = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return byType;

    return byType.filter((entry) => {
      if (entry.referenceNo.toLowerCase().includes(keyword)) return true;
      if (entry.description?.toLowerCase().includes(keyword)) return true;
      return entry.lines.some(
        (line) =>
          line.accountName.toLowerCase().includes(keyword) ||
          line.accountCode.toLowerCase().includes(keyword) ||
          (line.ref ?? "").toLowerCase().includes(keyword)
      );
    });
  }, [byType, search]);

  const sorted = useMemo(() => {
    const list = [...bySearch];
    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === "date") {
        comparison = new Date(a.rawDate).getTime() - new Date(b.rawDate).getTime();
      } else {
        comparison = a.referenceNo.localeCompare(b.referenceNo, undefined, { numeric: true });
      }
      return sortDir === "desc" ? -comparison : comparison;
    });
    return list;
  }, [bySearch, sortBy, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(field);
    setSortDir("asc");
  };

  const flatRows = sorted.flatMap((entry, entryIndex) =>
    entry.lines.map((line, lineIndex) => ({ entry, line, entryIndex, lineIndex }))
  );

  const rowHeight = density === "compact" ? 36 : 41;
  const { containerRef, page, setPage, totalPages, start, end, pagedData } = useDynamicPagination(flatRows, {
    dynamic: true,
    rowHeight,
    headerHeight: 0,
    buffer: 2,
  });

  const dateAriaSort = sortBy === "date" ? (sortDir === "asc" ? "ascending" : "descending") : "none";
  const referenceAriaSort = sortBy === "referenceNo" ? (sortDir === "asc" ? "ascending" : "descending") : "none";

  return (
    <Card className="surface-1 flex h-full flex-col overflow-hidden border-[var(--border)]">
      <CardHeader className="flex-shrink-0 pb-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-strong)]">Jurnal Umum</h2>
            <ToneText as="p" className="mt-0.5 text-xs">
              {branchName} - {bySearch.length} entri
            </ToneText>
            {summaryBadges ? <div className="mt-1 flex flex-wrap gap-1.5">{summaryBadges}</div> : null}
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            {actions ? <div>{actions}</div> : null}
            <div className="flex flex-wrap gap-2">
              {filters.map((entryType) => (
                <FilterPill
                  key={entryType}
                  label={entryType === "SEMUA" ? "Semua" : ENTRY_TYPE_LABELS[entryType]}
                  active={filter === entryType}
                  onClick={() => setFilter(entryType)}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 space-y-2">
          <DateFilter value={dateFilter} onChange={onDateFilterChange} />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari no bukti, akun, ref, atau keterangan..."
            className="h-8 bg-[var(--interactive-default)] text-xs"
            aria-label="Cari data jurnal"
          />
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col p-0 pt-0">
        {bySearch.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada data jurnal untuk filter ini
          </ToneText>
        ) : (
          <>
            <div ref={containerRef} className="flex min-h-0 flex-1 overflow-hidden">
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-1)]">
                    <th
                      aria-sort={dateAriaSort}
                      className="h-10 w-24 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort("date")}
                        className="flex items-center gap-1 rounded-sm transition-colors hover:text-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                      >
                        Tanggal
                        {sortBy === "date" ? (
                          sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    </th>
                    <th
                      aria-sort={referenceAriaSort}
                      className="h-10 w-40 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort("referenceNo")}
                        className="flex items-center gap-1 rounded-sm transition-colors hover:text-[var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                      >
                        No Bukti
                        {sortBy === "referenceNo" ? (
                          sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Nama Akun
                    </th>
                    <th className="h-10 w-20 px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Ref
                    </th>
                    <th className="h-10 w-32 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Debit
                    </th>
                    <th className="h-10 w-32 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Kredit
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagedData.map(({ entry, line, entryIndex, lineIndex }) => (
                    <tr
                      key={`${entry.id}-${lineIndex}`}
                      className={`border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${
                        entryIndex % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.6)]" : ""
                      }`}
                      style={{ height: rowHeight }}
                    >
                      <td className="truncate whitespace-nowrap px-4 text-xs text-[var(--text-muted)]">
                        {lineIndex === 0 ? entry.date : ""}
                      </td>
                      <td className="truncate whitespace-nowrap px-4">
                        {lineIndex === 0 ? (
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
                          <span
                            className={`block truncate text-xs ${
                              line.debit > 0 ? "font-medium text-[var(--text-strong)]" : "pl-4 text-[var(--text-muted)]"
                            }`}
                          >
                            {line.accountName}
                            {lineIndex === 0 && entry.description ? (
                              <span className="ml-2 text-[10px] font-normal text-[var(--text-soft)]">
                                - {entry.description}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      </td>
                      <td className="truncate px-4 text-center font-mono text-xs text-[var(--text-muted)]">
                        {line.ref ?? line.accountCode}
                      </td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs tabular-nums tone-positive">
                        {line.debit > 0 ? formatIDR(line.debit) : ""}
                      </td>
                      <td className="truncate whitespace-nowrap px-4 text-right font-mono text-xs tabular-nums tone-info">
                        {line.credit > 0 ? formatIDR(line.credit) : ""}
                      </td>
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
                  type="button"
                  onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                  disabled={page === 1}
                  className="rounded-md p-1 transition-colors hover:bg-[var(--interactive-hover)] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4 text-[var(--text-muted)]" />
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .filter((pageValue) => pageValue === 1 || pageValue === totalPages || Math.abs(pageValue - page) <= 1)
                  .reduce<(number | "...")[]>((acc, pageValue, index, array) => {
                    if (index > 0 && pageValue - (array[index - 1] as number) > 1) acc.push("...");
                    acc.push(pageValue);
                    return acc;
                  }, [])
                  .map((pageValue, index) =>
                    pageValue === "..." ? (
                      <span key={`dots-${index}`} className="px-1 text-xs text-[var(--text-soft)]">
                        ...
                      </span>
                    ) : (
                      <button
                        key={pageValue}
                        type="button"
                        onClick={() => setPage(pageValue as number)}
                        className={`h-7 min-w-[28px] rounded-md text-xs font-medium transition-colors ${
                          page === pageValue
                            ? "border border-[var(--border)] bg-[var(--interactive-active)] text-[var(--brand-strong)]"
                            : "text-[var(--text-muted)] hover:bg-[var(--interactive-hover)]"
                        }`}
                      >
                        {pageValue}
                      </button>
                    )
                  )}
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

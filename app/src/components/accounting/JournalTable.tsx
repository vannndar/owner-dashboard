"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { formatIDR } from "@/lib/accounting/ledger";
import { useDynamicPagination } from "./useDynamicPagination";
import { DateFilter, type DateFilterState } from "./DateFilter";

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

const ENTRY_TYPE_COLORS: Record<string, string> = {
    UMUM: "border-indigo-500/30 text-indigo-600 dark:text-indigo-400",
    PENYESUAIAN: "border-amber-500/30 text-amber-400",
    PENUTUP: "border-purple-500/30 text-purple-600 dark:text-purple-400",
};

function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${active
                ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-500 dark:text-indigo-300"
                : "bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:text-slate-600 dark:text-slate-300"
                }`}
        >
            {label}
        </button>
    );
}

export function JournalTable({ entries, branchName, dateFilter, onDateFilterChange }: {
    entries: JournalEntry[];
    branchName: string;
    dateFilter: DateFilterState;
    onDateFilterChange: (state: DateFilterState) => void;
}) {
    const [filter, setFilter] = useState<string>("SEMUA");
    const [sortBy, setSortBy] = useState<SortField>("date");
    const [sortDir, setSortDir] = useState<SortDir>("asc");

    const filters = ["SEMUA", "UMUM", "PENYESUAIAN", "PENUTUP"];
    const filtered = filter === "SEMUA" ? entries : entries.filter((e) => e.entryType === filter);

    // Sort entries
    const sorted = useMemo(() => {
        const arr = [...filtered];
        arr.sort((a, b) => {
            let cmp = 0;
            if (sortBy === "date") {
                cmp = new Date(a.rawDate).getTime() - new Date(b.rawDate).getTime();
            } else {
                cmp = a.referenceNo.localeCompare(b.referenceNo, undefined, { numeric: true });
            }
            return sortDir === "desc" ? -cmp : cmp;
        });
        return arr;
    }, [filtered, sortBy, sortDir]);

    const toggleSort = (field: SortField) => {
        if (sortBy === field) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(field);
            setSortDir("asc");
        }
    };

    // Flatten entries into individual rows for precise row-level pagination
    const flatRows = sorted.flatMap((entry, ei) =>
        entry.lines.map((line, li) => ({ entry, line, ei, li }))
    );

    const {
        containerRef,
        page,
        setPage,
        totalPages,
        start,
        end,
        pagedData,
    } = useDynamicPagination(flatRows, {
        dynamic: true,
        rowHeight: 41,
        headerHeight: 41,
        buffer: 2,
    });

    return (
        <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 flex flex-col h-full overflow-hidden">
            <CardHeader className="pb-2 flex-shrink-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Jurnal Umum</h2>
                        <p className="text-xs text-slate-600 dark:text-slate-500 mt-0.5">{branchName} · {filtered.length} entri</p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                        {filters.map((f) => (
                            <FilterPill key={f} label={f === "SEMUA" ? "Semua" : ENTRY_TYPE_LABELS[f]} active={filter === f} onClick={() => setFilter(f)} />
                        ))}
                    </div>
                </div>
                <div className="mt-2">
                    <DateFilter value={dateFilter} onChange={onDateFilterChange} />
                </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 min-h-0 flex flex-col pt-0">
                {filtered.length === 0 ? (
                    <div className="text-center py-12 text-slate-600 dark:text-slate-500 text-sm">Belum ada data jurnal</div>
                ) : (
                    <>
                        <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden">
                            <table className="w-full text-sm min-w-[600px]">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80">
                                        <th
                                            onClick={() => toggleSort("date")}
                                            className="text-left px-4 h-10 w-24 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors select-none"
                                        >
                                            <span className="flex items-center gap-1">
                                                Tanggal
                                                {sortBy === "date" ? (
                                                    sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                                                ) : (
                                                    <ArrowUpDown className="w-3 h-3 opacity-30" />
                                                )}
                                            </span>
                                        </th>
                                        <th
                                            onClick={() => toggleSort("referenceNo")}
                                            className="text-left px-4 h-10 w-40 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors select-none"
                                        >
                                            <span className="flex items-center gap-1">
                                                No Bukti
                                                {sortBy === "referenceNo" ? (
                                                    sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                                                ) : (
                                                    <ArrowUpDown className="w-3 h-3 opacity-30" />
                                                )}
                                            </span>
                                        </th>
                                        <th className="text-left px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Nama Akun</th>
                                        <th className="text-center px-4 h-10 w-20 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Ref</th>
                                        <th className="text-right px-4 h-10 w-32 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Debit</th>
                                        <th className="text-right px-4 h-10 w-32 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Kredit</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagedData.map(({ entry, line, ei, li }) => (
                                        <tr
                                            key={`${entry.id}-${li}`}
                                            className={`border-b border-slate-200 dark:border-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800/30 transition-colors h-[41px] ${ei % 2 === 0 ? "" : "bg-slate-50 dark:bg-slate-900/20"
                                                }`}
                                        >
                                            <td className="px-4 text-slate-600 dark:text-slate-500 whitespace-nowrap text-xs truncate">
                                                {li === 0 ? entry.date : ""}
                                            </td>
                                            <td className="px-4 whitespace-nowrap truncate">
                                                {li === 0 ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-slate-600 dark:text-slate-300 text-xs">{entry.referenceNo}</span>
                                                        <Badge variant="outline" className={`text-[10px] py-0 px-1.5 h-4 ${ENTRY_TYPE_COLORS[entry.entryType] ?? "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500"}`}>
                                                            {ENTRY_TYPE_LABELS[entry.entryType] ?? entry.entryType}
                                                        </Badge>
                                                    </div>
                                                ) : (
                                                    ""
                                                )}
                                            </td>
                                            <td className="px-4 truncate max-w-0">
                                                <div className="flex flex-col justify-center truncate">
                                                    <span className={`text-xs truncate block ${line.debit > 0 ? "text-slate-900 dark:text-white font-medium" : "text-slate-600 dark:text-slate-500 pl-4"}`}>
                                                        {line.accountName}
                                                        {li === 0 && entry.description && (
                                                            <span className="text-[10px] text-slate-500 ml-2 font-normal truncate">— {entry.description}</span>
                                                        )}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 text-center font-mono text-slate-600 dark:text-slate-500 text-xs truncate">
                                                {line.ref ?? line.accountCode}
                                            </td>
                                            <td className="px-4 text-right font-mono text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap text-xs truncate">
                                                {line.debit > 0 ? formatIDR(line.debit) : ""}
                                            </td>
                                            <td className="px-4 text-right font-mono text-blue-600 dark:text-blue-400 tabular-nums whitespace-nowrap text-xs truncate">
                                                {line.credit > 0 ? formatIDR(line.credit) : ""}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination footer */}
                        <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between bg-white dark:bg-slate-900/80">
                            <p className="text-xs text-slate-500 dark:text-slate-500">
                                Menampilkan {start + 1}–{Math.min(end, flatRows.length)} dari {flatRows.length} baris
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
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
                                            <span key={`dots-${i}`} className="px-1 text-xs text-slate-400">…</span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => setPage(p as number)}
                                                className={`min-w-[28px] h-7 rounded-md text-xs font-medium transition-all ${page === p
                                                    ? "bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30"
                                                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    }`}
                                            >
                                                {p}
                                            </button>
                                        )
                                    )}
                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}


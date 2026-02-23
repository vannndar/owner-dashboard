"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { TrialBalanceLine } from "@/lib/accounting/reports";
import { CheckCircle, XCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { useDynamicPagination } from "./useDynamicPagination";

interface Props {
    adjusted: TrialBalanceLine[];
    postClosing: TrialBalanceLine[];
    branchName: string;
}

export function TrialBalanceTable({ adjusted, postClosing, branchName }: Props) {
    const [view, setView] = useState<"adjusted" | "postclosing">("adjusted");
    const data = view === "adjusted" ? adjusted : postClosing;

    const totalDebit = data.reduce((s, l) => s + l.debit, 0);
    const totalCredit = data.reduce((s, l) => s + l.credit, 0);
    const isBalanced = Math.abs(totalDebit - totalCredit) < 1;

    const TYPE_LABELS: Record<string, string> = {
        ASET: "Aset",
        LIABILITAS: "Liabilitas",
        EKUITAS: "Ekuitas",
        PENDAPATAN: "Pendapatan",
        BEBAN: "Beban",
        KONTRA_ASET: "Kontra Aset",
    };

    const TYPE_COLORS: Record<string, string> = {
        ASET: "text-sky-400",
        LIABILITAS: "text-orange-600 dark:text-orange-400",
        EKUITAS: "text-purple-600 dark:text-purple-400",
        PENDAPATAN: "text-emerald-600 dark:text-emerald-400",
        BEBAN: "text-red-600 dark:text-red-400",
        KONTRA_ASET: "text-amber-400",
    };

    const {
        page,
        setPage,
        totalPages,
        start,
        end,
        pagedData: pagedLines,
    } = useDynamicPagination(data, {
        pageSize: 15,
    });

    return (
        <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 flex flex-col h-full overflow-hidden">
            <CardHeader className="pb-3 flex-shrink-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Neraca Saldo</h2>
                            <p className="text-xs text-slate-600 dark:text-slate-500 mt-0.5">{branchName}</p>
                        </div>
                        {isBalanced ? (
                            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-full">
                                <CheckCircle className="w-3 h-3" />
                                <span>Seimbang</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-1 text-red-600 dark:text-red-400 text-xs bg-red-50 dark:bg-red-500/10 border border-red-500/20 px-2 py-1 rounded-full">
                                <XCircle className="w-3 h-3" />
                                <span>Tidak Seimbang</span>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setView("adjusted")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${view === "adjusted"
                                ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-500 dark:text-indigo-300"
                                : "bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:text-slate-600 dark:text-slate-300"
                                }`}
                        >
                            Setelah Penyesuaian
                        </button>
                        <button
                            onClick={() => setView("postclosing")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${view === "postclosing"
                                ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-500 dark:text-indigo-300"
                                : "bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:text-slate-600 dark:text-slate-300"
                                }`}
                        >
                            Setelah Penutupan
                        </button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 min-h-0 flex flex-col pt-0">
                {data.length === 0 ? (
                    <div className="text-center py-12 text-slate-600 dark:text-slate-500 text-sm">Belum ada data</div>
                ) : (
                    <div className="flex-1 min-h-0 overflow-auto">
                        <table className="w-full text-sm min-w-[480px]">
                            <thead className="sticky top-0 z-10">
                                <tr className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur shadow-sm">
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-16">Kode</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Nama Akun</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-24">Kelompok</th>
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Debit</th>
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Kredit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagedLines.map((line, i) => (
                                    <tr
                                        key={line.code}
                                        className={`border-b border-slate-200 dark:border-slate-800/50 hover:bg-slate-100 dark:bg-slate-800/30 transition-colors ${i % 2 === 0 ? "" : "bg-slate-100 dark:bg-slate-900/20"}`}
                                    >
                                        <td className="px-4 py-2.5 text-right font-mono text-slate-600 dark:text-slate-500 text-xs">{line.code}</td>
                                        <td className="px-4 py-2.5 text-slate-900 dark:text-white">{line.name}</td>
                                        <td className="px-4 py-2.5">
                                            <span className={`text-xs ${TYPE_COLORS[line.type] ?? "text-slate-600 dark:text-slate-500"}`}>
                                                {TYPE_LABELS[line.type] ?? line.type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                                            {line.debit > 0 ? formatIDRFull(line.debit) : ""}
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono text-blue-600 dark:text-blue-400 tabular-nums whitespace-nowrap">
                                            {line.credit > 0 ? formatIDRFull(line.credit) : ""}
                                        </td>
                                    </tr>
                                ))}
                                {/* Total */}
                                {page === totalPages && (
                                    <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 font-bold h-11">
                                        <td colSpan={3} className="px-4 text-slate-600 dark:text-slate-300 text-sm truncate">Total</td>
                                        <td className="px-4 text-right font-mono text-slate-900 dark:text-white tabular-nums whitespace-nowrap text-xs truncate">
                                            {formatIDRFull(totalDebit)}
                                        </td>
                                        <td className="px-4 text-right font-mono text-slate-900 dark:text-white tabular-nums whitespace-nowrap text-xs truncate">
                                            {formatIDRFull(totalCredit)}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
                {/* Pagination footer */}
                <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between bg-white dark:bg-slate-900/80">
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                        Menampilkan {start + 1}–{Math.min(end, data.length)} dari {data.length} baris akun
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
            </CardContent>
        </Card>
    );
}

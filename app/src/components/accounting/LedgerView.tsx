"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatIDR, formatIDRFull } from "@/lib/accounting/ledger";
import type { LedgerLine } from "@/lib/accounting/ledger";
import { useDynamicPagination } from "./useDynamicPagination";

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
}

export function LedgerView({ accounts, ledgerByAccount, branchName }: Props) {
    const availableCodes = accounts.filter((a) => ledgerByAccount[a.code]?.lines.length > 0);
    const [selectedCode, setSelectedCode] = useState(availableCodes[0]?.code ?? "");

    const ledger = ledgerByAccount[selectedCode];
    const lines = ledger?.lines ?? [];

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
        rowHeight: 41,
        headerHeight: 41,
        buffer: 2,
    });

    return (
        <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 flex flex-col h-full overflow-hidden">
            <CardHeader className="pb-3 flex-shrink-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Buku Besar</h2>
                        <p className="text-xs text-slate-600 dark:text-slate-500 mt-0.5">{branchName} · Format kartu akun</p>
                    </div>
                    {/* Pilih akun */}
                    <select
                        value={selectedCode}
                        onChange={(e) => setSelectedCode(e.target.value)}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 dark:focus:ring-indigo-500/40 min-w-[200px]"
                    >
                        {availableCodes.length === 0 ? (
                            <option>-- Belum ada akun --</option>
                        ) : (
                            availableCodes.map((a) => (
                                <option key={a.code} value={a.code}>
                                    {a.code} — {a.name}
                                </option>
                            ))
                        )}
                    </select>
                </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 min-h-0 flex flex-col pt-0">
                {!ledger || ledger.lines.length === 0 ? (
                    <div className="text-center py-12 text-slate-600 dark:text-slate-500 text-sm">
                        {availableCodes.length === 0 ? "Belum ada data transaksi" : "Tidak ada transaksi untuk akun ini"}
                    </div>
                ) : (
                    <>
                        {/* Akun header */}
                        <div className="flex-shrink-0 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 flex items-center justify-between">
                            <div>
                                <p className="font-semibold text-slate-900 dark:text-white text-sm">
                                    Akun {ledger.code} — {ledger.name}
                                </p>
                                <p className="text-xs text-slate-600 dark:text-slate-500">
                                    {ledger.type} · Saldo Normal: {ledger.normalBalance}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-600 dark:text-slate-500">Saldo Akhir</p>
                                <p className={`font-bold text-base ${ledger.lines[ledger.lines.length - 1]?.balance >= 0 ? "text-slate-900 dark:text-white" : "text-red-600 dark:text-red-400"}`}>
                                    Rp {formatIDRFull(Math.abs(ledger.lines[ledger.lines.length - 1]?.balance ?? 0))}
                                </p>
                            </div>
                        </div>

                        <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden">
                            <table className="w-full text-sm min-w-[560px]">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                                        <th className="text-left px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-24">Tanggal</th>
                                        <th className="text-left px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-36">No Bukti</th>
                                        <th className="text-left px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Keterangan</th>
                                        <th className="text-right px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-32">Debit</th>
                                        <th className="text-right px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-32">Kredit</th>
                                        <th className="text-right px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-36">Saldo</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagedLines.map((line, i) => (
                                        <tr
                                            key={i}
                                            className={`border-b border-slate-200 dark:border-slate-800/50 hover:bg-slate-100 dark:bg-slate-800/30 transition-colors h-[41px] ${i % 2 === 0 ? "" : "bg-slate-100 dark:bg-slate-900/20"}`}
                                        >
                                            <td className="px-4 text-slate-600 dark:text-slate-500 whitespace-nowrap text-xs truncate">{line.date}</td>
                                            <td className="px-4 font-mono text-slate-600 dark:text-slate-300 text-xs whitespace-nowrap truncate">{line.referenceNo}</td>
                                            <td className="px-4 text-slate-600 dark:text-slate-500 text-xs truncate">{line.description || "—"}</td>
                                            <td className="px-4 text-right font-mono text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap text-xs truncate">
                                                {line.debit > 0 ? formatIDR(line.debit) : ""}
                                            </td>
                                            <td className="px-4 text-right font-mono text-blue-600 dark:text-blue-400 tabular-nums whitespace-nowrap text-xs truncate">
                                                {line.credit > 0 ? formatIDR(line.credit) : ""}
                                            </td>
                                            <td className="px-4 text-right font-mono text-slate-900 dark:text-white tabular-nums font-medium whitespace-nowrap text-xs truncate">
                                                {formatIDRFull(line.balance)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination footer */}
                        <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between bg-white dark:bg-slate-900/80">
                            <p className="text-xs text-slate-500 dark:text-slate-500">
                                Menampilkan {start + 1}–{Math.min(end, lines.length)} dari {lines.length} baris ledger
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

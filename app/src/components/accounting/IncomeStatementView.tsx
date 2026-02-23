"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { IncomeStatementData } from "@/lib/accounting/reports";

interface Props {
    data: IncomeStatementData;
    branchName: string;
}

function Row({ label, amount, bold, indent, separator }: {
    label: string; amount?: number; bold?: boolean; indent?: boolean; separator?: boolean;
}) {
    return (
        <>
            {separator && <tr><td colSpan={2} className="px-4 py-1"><div className="border-t border-slate-300 dark:border-slate-700" /></td></tr>}
            <tr className={`${bold ? "bg-slate-100 dark:bg-slate-800/40 font-bold" : "hover:bg-slate-100 dark:bg-slate-800/20"} transition-colors`}>
                <td className={`px-4 py-2 text-sm ${bold ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"} ${indent ? "pl-8" : ""}`}>
                    {label}
                </td>
                <td className={`px-4 py-2 text-right font-mono tabular-nums text-sm whitespace-nowrap ${bold
                    ? amount !== undefined && amount < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-slate-900 dark:text-white"
                    : "text-slate-600 dark:text-slate-300"
                    }`}>
                    {amount !== undefined ? `Rp ${formatIDRFull(Math.abs(amount))}${amount < 0 ? " (Rugi)" : ""}` : ""}
                </td>
            </tr>
        </>
    );
}

export function IncomeStatementView({ data, branchName }: Props) {
    const now = new Date();
    const periodLabel = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });

    return (
        <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
            <CardContent className="p-0">
                {/* Header laporan */}
                <div className="text-center py-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-4">
                    <h2 className="text-slate-900 dark:text-white font-bold text-base">{branchName}</h2>
                    <p className="text-slate-600 dark:text-slate-500 text-sm font-medium mt-0.5">Laporan Laba Rugi</p>
                    <p className="text-slate-600 dark:text-slate-500 text-xs mt-0.5">Untuk Periode yang Berakhir {periodLabel}</p>
                </div>

                {data.revenues.length === 0 && data.expenses.length === 0 ? (
                    <div className="text-center py-12 text-slate-600 dark:text-slate-500 text-sm">Belum ada data pendapatan atau beban</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[360px]">
                            <tbody>
                                {/* Pendapatan */}
                                <tr className="border-b border-slate-200 dark:border-slate-800">
                                    <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/60">
                                        Pendapatan
                                    </td>
                                </tr>
                                {data.revenues.map((r) => (
                                    <Row key={r.code} label={r.name} amount={r.amount} indent />
                                ))}
                                <Row label="Total Pendapatan" amount={data.totalRevenue} bold separator />

                                {/* Beban */}
                                <tr className="border-b border-slate-200 dark:border-slate-800">
                                    <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/60">
                                        Beban
                                    </td>
                                </tr>
                                {data.expenses.map((e) => (
                                    <Row key={e.code} label={e.name} amount={e.amount} indent />
                                ))}
                                <Row label="Total Beban" amount={data.totalExpense} bold separator />

                                {/* Laba/Rugi */}
                                <tr className="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/60">
                                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white text-sm">
                                        {data.netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih"}
                                    </td>
                                    <td className={`px-4 py-3 text-right font-bold font-mono tabular-nums text-base whitespace-nowrap ${data.netIncome >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                                        }`}>
                                        Rp {formatIDRFull(Math.abs(data.netIncome))}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

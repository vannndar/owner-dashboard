"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { BalanceSheetData } from "@/lib/accounting/reports";

interface Props {
    data: BalanceSheetData;
    branchName: string;
}

function SectionHeader({ label }: { label: string }) {
    return (
        <tr className="border-b border-slate-200 dark:border-slate-800">
            <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/60">
                {label}
            </td>
        </tr>
    );
}

function DataRow({ label, amount, indent, isContra, bold }: {
    label: string; amount: number; indent?: boolean; isContra?: boolean; bold?: boolean;
}) {
    return (
        <tr className={`${bold ? "bg-slate-100 dark:bg-slate-800/40 font-bold border-t border-slate-300 dark:border-slate-700" : "hover:bg-slate-100 dark:bg-slate-800/20"} transition-colors`}>
            <td className={`px-4 py-2 text-sm ${bold ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"} ${indent ? "pl-8" : ""}`}>
                {isContra ? `(Dikurangi) ${label}` : label}
            </td>
            <td className={`px-4 py-2 text-right font-mono tabular-nums text-sm whitespace-nowrap ${bold ? "text-slate-900 dark:text-white" : isContra ? "text-red-600 dark:text-red-400" : "text-slate-600 dark:text-slate-300"}`}>
                {isContra ? `(Rp ${formatIDRFull(amount)})` : `Rp ${formatIDRFull(Math.abs(amount))}`}
            </td>
        </tr>
    );
}

export function BalanceSheetView({ data, branchName }: Props) {
    const now = new Date();
    const dateLabel = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
    const isBalanced = Math.abs(data.totalAssets - (data.totalLiabilities + data.equity.totalEquity)) < 1;

    return (
        <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
            <CardContent className="p-0">
                {/* Header */}
                <div className="text-center py-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-4">
                    <h2 className="text-slate-900 dark:text-white font-bold text-base">{branchName}</h2>
                    <p className="text-slate-600 dark:text-slate-500 text-sm font-medium mt-0.5">Laporan Posisi Keuangan (Neraca)</p>
                    <p className="text-slate-600 dark:text-slate-500 text-xs mt-0.5">Per {dateLabel}</p>
                </div>

                <div className="grid lg:grid-cols-2 gap-0 lg:divide-x lg:divide-slate-800">
                    {/* Kiri: Aset */}
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[280px]">
                            <tbody>
                                <SectionHeader label="ASET" />
                                {data.assets
                                    .filter((a) => !a.isContra)
                                    .map((a) => (
                                        <DataRow key={a.code} label={a.name} amount={a.amount} indent />
                                    ))}
                                {data.assets
                                    .filter((a) => a.isContra)
                                    .map((a) => (
                                        <DataRow key={a.code} label={a.name} amount={a.amount} indent isContra />
                                    ))}
                                <DataRow label="Total Aset" amount={data.totalAssets} bold />
                            </tbody>
                        </table>
                    </div>

                    {/* Kanan: Liabilitas + Ekuitas */}
                    <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800 lg:border-t-0">
                        <table className="w-full min-w-[280px]">
                            <tbody>
                                {/* Liabilitas */}
                                <SectionHeader label="LIABILITAS" />
                                {data.liabilities.length === 0 ? (
                                    <tr><td colSpan={2} className="px-8 py-2 text-slate-600 text-sm italic">(Tidak ada)</td></tr>
                                ) : (
                                    data.liabilities.map((l) => (
                                        <DataRow key={l.code} label={l.name} amount={l.amount} indent />
                                    ))
                                )}
                                <DataRow label="Total Liabilitas" amount={data.totalLiabilities} bold />

                                {/* Ekuitas */}
                                <SectionHeader label="EKUITAS" />
                                <DataRow label="Modal" amount={data.equity.modal} indent />
                                <tr className="hover:bg-slate-100 dark:bg-slate-800/20 transition-colors">
                                    <td className="px-8 py-2 text-sm text-slate-600 dark:text-slate-300">
                                        {data.equity.netIncome >= 0 ? "Ditambah: Laba Bersih" : "Dikurangi: Rugi Bersih"}
                                    </td>
                                    <td className={`px-4 py-2 text-right font-mono tabular-nums text-sm whitespace-nowrap ${data.equity.netIncome >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                        {data.equity.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(data.equity.netIncome))}
                                    </td>
                                </tr>
                                {data.equity.prive > 0 && (
                                    <tr className="hover:bg-slate-100 dark:bg-slate-800/20 transition-colors">
                                        <td className="px-8 py-2 text-sm text-slate-600 dark:text-slate-300">Dikurangi: Prive</td>
                                        <td className="px-4 py-2 text-right font-mono tabular-nums text-sm whitespace-nowrap text-red-600 dark:text-red-400">
                                            (Rp {formatIDRFull(data.equity.prive)})
                                        </td>
                                    </tr>
                                )}
                                <DataRow label="Total Ekuitas" amount={data.equity.totalEquity} bold />

                                {/* Total Liabilitas + Ekuitas */}
                                <tr className="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/60 font-bold">
                                    <td className="px-4 py-3 text-slate-900 dark:text-white text-sm">Total Liabilitas dan Ekuitas</td>
                                    <td className={`px-4 py-3 text-right font-bold font-mono tabular-nums whitespace-nowrap ${isBalanced ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                        Rp {formatIDRFull(data.totalLiabilities + data.equity.totalEquity)}
                                    </td>
                                </tr>
                                {isBalanced && (
                                    <tr>
                                        <td colSpan={2} className="px-4 pb-3 text-xs text-emerald-500 text-center">
                                            ✓ Seimbang — Total Aset = Total Liabilitas + Ekuitas
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

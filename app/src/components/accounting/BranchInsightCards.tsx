"use client";

import { TrendingUp, TrendingDown, DollarSign, FileText } from "lucide-react";
import { formatIDRFull } from "@/lib/accounting/ledger";

interface Props {
    totalRevenue: number;
    totalExpense: number;
    netIncome: number;
    totalEntries: number;
    totalAssets: number;
}

export function BranchInsightCards({
    totalRevenue,
    totalExpense,
    netIncome,
    totalEntries,
    totalAssets,
}: Props) {
    const cards = [
        {
            label: "Pendapatan",
            value: totalRevenue,
            prefix: "Rp",
            icon: TrendingUp,
            color: "text-indigo-600 dark:text-indigo-400",
            bgIcon: "bg-indigo-50 dark:bg-indigo-500/10",
        },
        {
            label: "Beban",
            value: totalExpense,
            prefix: "Rp",
            icon: TrendingDown,
            color: "text-red-600 dark:text-red-400",
            bgIcon: "bg-red-50 dark:bg-red-500/10",
        },
        {
            label: netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih",
            value: Math.abs(netIncome),
            prefix: netIncome >= 0 ? "+Rp" : "-Rp",
            icon: DollarSign,
            color: netIncome >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400",
            bgIcon: netIncome >= 0
                ? "bg-emerald-50 dark:bg-emerald-500/10"
                : "bg-red-50 dark:bg-red-500/10",
        },
        {
            label: "Total Aset",
            value: totalAssets,
            prefix: "Rp",
            icon: FileText,
            color: "text-sky-600 dark:text-sky-400",
            bgIcon: "bg-sky-50 dark:bg-sky-500/10",
        },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {cards.map((card) => (
                <div
                    key={card.label}
                    className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2.5 flex items-center gap-2.5"
                >
                    <div className={`${card.bgIcon} rounded-md p-1.5 flex-shrink-0`}>
                        <card.icon className={`w-3.5 h-3.5 ${card.color}`} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 dark:text-slate-500 uppercase tracking-wider font-medium truncate">
                            {card.label}
                        </p>
                        <p className={`text-sm font-bold ${card.color} tabular-nums truncate`}>
                            {card.prefix} {formatIDRFull(card.value)}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}

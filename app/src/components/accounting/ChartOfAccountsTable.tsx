"use client";

import { Fragment } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Account {
    code: string;
    name: string;
    type: string;
    normalBalance: string;
    isActive?: boolean;
}

const TYPE_LABELS: Record<string, string> = {
    ASET: "Aset",
    LIABILITAS: "Liabilitas",
    EKUITAS: "Ekuitas",
    PENDAPATAN: "Pendapatan",
    BEBAN: "Beban",
    KONTRA_ASET: "Kontra Aset",
};

const TYPE_COLORS: Record<string, string> = {
    ASET: "border-sky-500/30 text-sky-400",
    LIABILITAS: "border-orange-500/30 text-orange-600 dark:text-orange-400",
    EKUITAS: "border-purple-500/30 text-purple-600 dark:text-purple-400",
    PENDAPATAN: "border-emerald-500/30 text-emerald-600 dark:text-emerald-400",
    BEBAN: "border-red-500/30 text-red-600 dark:text-red-400",
    KONTRA_ASET: "border-amber-500/30 text-amber-400",
};

const GROUPS = ["ASET", "LIABILITAS", "EKUITAS", "PENDAPATAN", "BEBAN", "KONTRA_ASET"];

export function ChartOfAccountsTable({ accounts, branchName }: { accounts: Account[]; branchName: string }) {
    // Group akun by type, sort by code
    const grouped = GROUPS.map((type) => ({
        type,
        label: TYPE_LABELS[type],
        accounts: accounts
            .filter((a) => a.type === type)
            .sort((a, b) => a.code.localeCompare(b.code)),
    })).filter((g) => g.accounts.length > 0);

    return (
        <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 flex flex-col h-full overflow-hidden">
            <CardHeader className="pb-3 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Daftar Akun (Chart of Accounts)</h2>
                        <p className="text-xs text-slate-600 dark:text-slate-500 mt-0.5">{branchName} · {accounts.length} akun terdaftar</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end max-w-xs">
                        {GROUPS.filter(t => accounts.some(a => a.type === t)).map((type) => (
                            <Badge key={type} variant="outline" className={`text-[10px] ${TYPE_COLORS[type]}`}>
                                {TYPE_LABELS[type]}
                            </Badge>
                        ))}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 min-h-0 flex flex-col pt-0">
                {accounts.length === 0 ? (
                    <div className="text-center py-12 text-slate-600 dark:text-slate-500 text-sm">
                        Belum ada akun terdaftar. Sinkronisasi dari aplikasi kasir menggunakan{" "}
                        <code className="text-indigo-600 dark:text-indigo-400">POST /api/v1/sync/accounts</code>
                    </div>
                ) : (
                    <div className="flex-1 min-h-0 overflow-auto">
                        <table className="w-full text-sm min-w-[480px]">
                            <thead className="sticky top-0 z-10">
                                <tr className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur shadow-sm">
                                    <th className="text-right px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-20">Kode</th>
                                    <th className="text-left px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider">Nama Akun</th>
                                    <th className="text-left px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-32">Kelompok</th>
                                    <th className="text-center px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-28">Saldo Normal</th>
                                    <th className="text-center px-4 h-10 text-xs font-semibold text-slate-600 dark:text-slate-500 uppercase tracking-wider w-20">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {grouped.map((group) => (
                                    <Fragment key={group.type}>
                                        {/* Group header row */}
                                        <tr className="bg-slate-50 dark:bg-slate-900/60 h-[45px]">
                                            <td colSpan={5} className={`px-4 text-xs font-bold uppercase tracking-widest ${TYPE_COLORS[group.type]?.split(" ")[1]}`}>
                                                {group.label} ({group.accounts.length} akun)
                                            </td>
                                        </tr>
                                        {/* Account rows */}
                                        {group.accounts.map((acc, i) => (
                                            <tr
                                                key={acc.code}
                                                className={`border-b border-slate-800/40 hover:bg-slate-100 dark:bg-slate-800/30 transition-colors h-[45px] ${i % 2 === 0 ? "" : "bg-slate-100 dark:bg-slate-900/20"}`}
                                            >
                                                <td className="px-4 text-right font-mono text-slate-600 dark:text-slate-300 font-semibold text-sm truncate">
                                                    {acc.code}
                                                </td>
                                                <td className="px-4 text-slate-900 dark:text-white truncate">
                                                    {acc.name}
                                                </td>
                                                <td className="px-4 truncate">
                                                    <Badge variant="outline" className={`text-[11px] py-0 px-1.5 h-4 ${TYPE_COLORS[acc.type] ?? "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500"}`}>
                                                        {TYPE_LABELS[acc.type] ?? acc.type}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 text-center truncate">
                                                    <span className={`text-[10px] font-medium px-2 h-4 flex items-center justify-center w-fit mx-auto rounded-full ${acc.normalBalance === "DEBIT"
                                                        ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                                        : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                                                        }`}>
                                                        {acc.normalBalance}
                                                    </span>
                                                </td>
                                                <td className="px-4 text-center truncate">
                                                    <span className={`text-[10px] font-medium ${acc.isActive !== false ? "text-emerald-600 dark:text-emerald-400" : "text-slate-600"
                                                        }`}>
                                                        {acc.isActive !== false ? "Aktif" : "Nonaktif"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

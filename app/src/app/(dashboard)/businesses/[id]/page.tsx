import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin, Plus, ChevronRight, Key, Building2, TrendingUp, TrendingDown } from "lucide-react";
import { aggregateAccountBalances, calculateIncomeStatement } from "@/lib/accounting/reports";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { AddBranchDialog } from "@/components/businesses/AddBranchDialog";

export const dynamic = "force-dynamic";

export default async function BusinessDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    const business = await prisma.business.findFirst({
        where: { id, ownerId: session.user.id },
        include: {
            branches: {
                include: {
                    accounts: true,
                    journalEntries: {
                        include: { lines: true },
                    },
                },
                orderBy: { createdAt: "asc" },
            },
        },
    });

    if (!business) notFound();

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const branchStats = business.branches.map((branch) => {
        const thisMonthLines = branch.journalEntries
            .filter((e) => new Date(e.date) >= startOfMonth && (e.entryType === "UMUM" || e.entryType === "PENYESUAIAN"))
            .flatMap((e) => e.lines.map((l) => ({ ...l, debit: Number(l.debit), credit: Number(l.credit), entry: e })));

        const balances = aggregateAccountBalances(thisMonthLines, branch.accounts);
        const stmt = calculateIncomeStatement(balances);

        return {
            id: branch.id,
            name: branch.name,
            address: branch.address,
            apiKey: branch.apiKey,
            isActive: branch.isActive,
            revenue: stmt.totalRevenue,
            expense: stmt.totalExpense,
            netIncome: stmt.netIncome,
            entryCount: branch.journalEntries.length,
        };
    });

    const totalRevenue = branchStats.reduce((s, b) => s + b.revenue, 0);
    const totalExpense = branchStats.reduce((s, b) => s + b.expense, 0);
    const totalNet = totalRevenue - totalExpense;

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            {/* Header */}
            <div>
                <Link href="/businesses" className="flex items-center gap-2 text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:text-white text-sm mb-4 w-fit transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Kembali ke Bisnis
                </Link>
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{business.name}</h1>
                            <Badge variant="outline" className={business.isActive ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400" : "border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-500"}>
                                {business.isActive ? "Aktif" : "Nonaktif"}
                            </Badge>
                        </div>
                        <p className="text-slate-600 dark:text-slate-500 text-sm">{business.type} · {business.branches.length} Cabang</p>
                    </div>
                    <AddBranchDialog businessId={business.id} />
                </div>
            </div>

            {/* KPI Bulan Ini */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: "Pendapatan", val: totalRevenue, color: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-500/20" },
                    { label: "Beban", val: totalExpense, color: "text-red-600 dark:text-red-400", border: "border-red-500/20" },
                    { label: "Laba Bersih", val: totalNet, color: totalNet >= 0 ? "text-indigo-600 dark:text-indigo-400" : "text-orange-600 dark:text-orange-400", border: totalNet >= 0 ? "border-indigo-500/20" : "border-orange-500/20" },
                ].map((k) => (
                    <Card key={k.label} className={`bg-white shadow-sm dark:bg-slate-900/50 border ${k.border}`}>
                        <CardContent className="p-4">
                            <p className="text-xs text-slate-600 dark:text-slate-500 mb-1">{k.label} bulan ini</p>
                            <p className={`font-bold text-lg ${k.color}`}>
                                <span className="text-xs font-normal opacity-70 mr-0.5">Rp</span>
                                {formatIDRFull(Math.abs(k.val))}
                                {k.val < 0 && <span className="text-xs font-normal ml-1 opacity-70">(Rugi)</span>}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Branch list */}
            <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base text-slate-900 dark:text-white">Daftar Cabang</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {business.branches.length === 0 ? (
                        <div className="text-center py-8">
                            <MapPin className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                            <p className="text-slate-600 dark:text-slate-500 text-sm">Belum ada cabang</p>
                        </div>
                    ) : (
                        business.branches.map((branch, idx) => {
                            const stat = branchStats[idx];
                            return (
                                <Link key={branch.id} href={`/businesses/${business.id}/branches/${branch.id}`}>
                                    <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-100 dark:bg-slate-800/30 hover:bg-slate-200 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group border border-transparent hover:border-slate-300 dark:hover:border-slate-700">
                                        <div className="w-9 h-9 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                                            <MapPin className="w-4 h-4 text-slate-600 dark:text-slate-500" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-medium text-slate-900 dark:text-white text-sm group-hover:text-indigo-500 dark:text-indigo-300 transition-colors">{branch.name}</p>
                                                <Badge variant="outline" className="text-[10px] border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500">
                                                    {stat.entryCount} entri
                                                </Badge>
                                            </div>
                                            {branch.address && <p className="text-xs text-slate-600 dark:text-slate-500 truncate">{branch.address}</p>}
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className={`text-sm font-semibold ${stat.netIncome >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                                {stat.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(stat.netIncome))}
                                            </p>
                                            <p className="text-xs text-slate-600 dark:text-slate-500">laba bulan ini</p>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-indigo-600 dark:text-indigo-400 transition-colors flex-shrink-0" />
                                    </div>
                                </Link>
                            );
                        })
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

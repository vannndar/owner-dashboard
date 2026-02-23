import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    TrendingUp, TrendingDown, Building2, MapPin,
    ArrowRight, CircleDollarSign, Minus
} from "lucide-react";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { aggregateAccountBalances, calculateIncomeStatement } from "@/lib/accounting/reports";
import { DashboardChart } from "@/components/charts/DashboardChart";

export const dynamic = "force-dynamic";

async function getOwnerStats(userId: string) {
    const businesses = await prisma.business.findMany({
        where: { ownerId: userId, isActive: true },
        include: {
            branches: {
                where: { isActive: true },
                include: {
                    accounts: true,
                    journalEntries: {
                        include: { lines: true },
                    },
                },
            },
        },
        orderBy: { createdAt: "asc" },
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Kalkulasi per bisnis
    const businessStats = businesses.map((biz) => {
        let totalRevenue = 0;
        let totalExpense = 0;

        for (const branch of biz.branches) {
            // Filter transaksi bulan ini
            const thisMonthLines = branch.journalEntries
                .filter((e) => new Date(e.date) >= startOfMonth)
                .filter((e) => e.entryType === "UMUM" || e.entryType === "PENYESUAIAN")
                .flatMap((e) => e.lines.map((l) => ({ ...l, debit: Number(l.debit), credit: Number(l.credit), entry: e })));

            const allLines = branch.journalEntries
                .filter((e) => e.entryType === "UMUM" || e.entryType === "PENYESUAIAN")
                .flatMap((e) => e.lines.map((l) => ({ ...l, debit: Number(l.debit), credit: Number(l.credit), entry: e })));

            const balances = aggregateAccountBalances(allLines, branch.accounts);
            const monthBalances = aggregateAccountBalances(thisMonthLines, branch.accounts);
            const stmt = calculateIncomeStatement(monthBalances);
            totalRevenue += stmt.totalRevenue;
            totalExpense += stmt.totalExpense;
        }

        return {
            id: biz.id,
            name: biz.name,
            type: biz.type,
            branchCount: biz.branches.length,
            revenue: totalRevenue,
            expense: totalExpense,
            netIncome: totalRevenue - totalExpense,
        };
    });

    const totalRevenue = businessStats.reduce((s, b) => s + b.revenue, 0);
    const totalExpense = businessStats.reduce((s, b) => s + b.expense, 0);
    const totalNetIncome = totalRevenue - totalExpense;
    const totalBranches = businessStats.reduce((s, b) => s + b.branchCount, 0);

    return { businesses: businessStats, totalRevenue, totalExpense, totalNetIncome, totalBranches, bizCount: businesses.length };
}

export default async function DashboardPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    const stats = await getOwnerStats(session.user.id);
    const now = new Date();
    const monthLabel = now.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

    const kpiCards = [
        {
            label: "Total Pendapatan",
            value: formatIDRFull(stats.totalRevenue),
            prefix: "Rp",
            icon: CircleDollarSign,
            color: "text-emerald-600 dark:text-emerald-400",
            bg: "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/20",
        },
        {
            label: "Total Beban",
            value: formatIDRFull(stats.totalExpense),
            prefix: "Rp",
            icon: Minus,
            color: "text-red-600 dark:text-red-400",
            bg: "bg-red-50 dark:bg-red-500/10 border-red-500/20",
        },
        {
            label: "Laba Bersih",
            value: formatIDRFull(Math.abs(stats.totalNetIncome)),
            prefix: "Rp",
            icon: stats.totalNetIncome >= 0 ? TrendingUp : TrendingDown,
            color: stats.totalNetIncome >= 0 ? "text-indigo-600 dark:text-indigo-400" : "text-orange-600 dark:text-orange-400",
            bg: stats.totalNetIncome >= 0
                ? "bg-indigo-50 dark:bg-indigo-500/10 border-indigo-500/20"
                : "bg-orange-50 dark:bg-orange-500/10 border-orange-500/20",
            suffix: stats.totalNetIncome < 0 ? " (Rugi)" : "",
        },
        {
            label: "Total Cabang",
            value: String(stats.totalBranches),
            icon: MapPin,
            color: "text-purple-600 dark:text-purple-400",
            bg: "bg-purple-50 dark:bg-purple-500/10 border-purple-500/20",
        },
    ];

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
                <p className="text-slate-600 dark:text-slate-500 text-sm mt-0.5">
                    {stats.bizCount} Bisnis · {stats.totalBranches} Cabang · Periode: {monthLabel}
                </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {kpiCards.map((kpi) => (
                    <Card key={kpi.label} className={`border ${kpi.bg} bg-white shadow-sm dark:bg-slate-900/50`}>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-xs text-slate-600 dark:text-slate-500 font-medium">{kpi.label}</p>
                                <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                            </div>
                            <p className={`text-lg font-bold ${kpi.color} leading-tight`}>
                                {kpi.prefix && <span className="text-xs font-normal mr-0.5 opacity-70">{kpi.prefix}</span>}
                                {kpi.value}
                                {kpi.suffix && <span className="text-xs font-normal ml-1 opacity-70">{kpi.suffix}</span>}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Chart placeholder & Business list */}
            <div className="grid lg:grid-cols-5 gap-6">
                {/* Chart */}
                <Card className="lg:col-span-3 bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base text-slate-900 dark:text-white">Tren Pendapatan vs Beban</CardTitle>
                        <p className="text-xs text-slate-600 dark:text-slate-500">Bulan ini — Real-time dari semua cabang</p>
                    </CardHeader>
                    <CardContent>
                        <DashboardChart
                            revenue={stats.totalRevenue}
                            expense={stats.totalExpense}
                            netIncome={stats.totalNetIncome}
                        />
                    </CardContent>
                </Card>

                {/* Business ranking */}
                <Card className="lg:col-span-2 bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base text-slate-900 dark:text-white">Bisnis Saya</CardTitle>
                            <Link href="/businesses" className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:text-indigo-300 flex items-center gap-1">
                                Lihat semua <ArrowRight className="w-3 h-3" />
                            </Link>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {stats.businesses.length === 0 ? (
                            <div className="text-center py-6">
                                <Building2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                                <p className="text-slate-600 dark:text-slate-500 text-sm">Belum ada bisnis</p>
                                <Link href="/businesses" className="text-indigo-600 dark:text-indigo-400 text-xs hover:underline mt-1 inline-block">
                                    Tambah bisnis pertama
                                </Link>
                            </div>
                        ) : (
                            stats.businesses.sort((a, b) => b.netIncome - a.netIncome).map((biz) => (
                                <Link key={biz.id} href={`/businesses/${biz.id}`}>
                                    <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 dark:bg-slate-800/50 transition-colors group cursor-pointer">
                                        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-indigo-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                                            <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate group-hover:text-indigo-500 dark:text-indigo-300">{biz.name}</p>
                                            <p className="text-xs text-slate-600 dark:text-slate-500">{biz.branchCount} cabang · {biz.type}</p>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className={`text-xs font-semibold ${biz.netIncome >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                                {biz.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(biz.netIncome))}
                                            </p>
                                            <Badge variant="outline" className="text-[10px] border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500 mt-0.5">
                                                {biz.netIncome >= 0 ? "Laba" : "Rugi"}
                                            </Badge>
                                        </div>
                                    </div>
                                </Link>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

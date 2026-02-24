import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Key } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BranchAccountingTabs } from "@/components/accounting/BranchAccountingTabs";
import { BranchInsightCards } from "@/components/accounting/BranchInsightCards";
import { aggregateAccountBalances, calculateIncomeStatement, calculateTrialBalance, calculateBalanceSheet } from "@/lib/accounting/reports";
import { calculateLedger } from "@/lib/accounting/ledger";

/** Convert a Date to YYYY-MM-DD via UTC ISO string (Prisma DateTime at UTC midnight) */
function toDateOnly(d: Date): string {
    return d.toISOString().slice(0, 10);
}

/** Format date for display using UTC to avoid timezone shift */
function formatDateID(d: Date): string {
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yy = String(d.getUTCFullYear()).slice(2);
    return `${dd}/${mm}/${yy}`;
}

export const dynamic = "force-dynamic";

export default async function BranchPage({
    params,
}: {
    params: Promise<{ id: string; branchId: string }>;
}) {
    const { id, branchId } = await params;
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    // Verifikasi kepemilikan
    const branch = await prisma.branch.findFirst({
        where: {
            id: branchId,
            business: { id, ownerId: session.user.id },
        },
        include: {
            business: true,
            accounts: { orderBy: { code: "asc" } },
            journalEntries: {
                include: { lines: true },
                orderBy: { date: "asc" },
            },
        },
    });

    if (!branch) notFound();

    // Semua lines untuk kalkulasi — pisahkan per jenis
    const allLines = branch.journalEntries.flatMap((e) =>
        e.lines.map((l) => ({
            ...l,
            entry: {
                date: e.date,
                referenceNo: e.referenceNo,
                entryType: e.entryType,
                description: e.description,
            },
        }))
    );

    // Jurnal Umum (semua entries formatted)
    const journalEntries = branch.journalEntries.map((e) => ({
        id: e.id,
        rawDate: toDateOnly(new Date(e.date)),
        date: formatDateID(new Date(e.date)),
        referenceNo: e.referenceNo,
        entryType: e.entryType,
        description: e.description,
        lines: e.lines.map((l) => ({
            accountCode: l.accountCode,
            accountName: l.accountName,
            ref: l.ref,
            debit: l.debit,
            credit: l.credit,
        })),
    }));

    // Buku Besar per akun
    const ledgerByAccount: Record<string, { code: string; name: string; type: string; normalBalance: string; lines: ReturnType<typeof calculateLedger> }> = {};
    for (const acc of branch.accounts) {
        const accLines = allLines.filter((l) => l.accountCode === acc.code);
        ledgerByAccount[acc.code] = {
            code: acc.code,
            name: acc.name,
            type: acc.type,
            normalBalance: acc.normalBalance,
            lines: calculateLedger(accLines, acc.normalBalance),
        };
    }

    // Neraca Saldo (Setelah Penyesuaian: UMUM + PENYESUAIAN)
    const adjLines = allLines.filter(
        (l) => l.entry.entryType === "UMUM" || l.entry.entryType === "PENYESUAIAN"
    );
    const adjBalances = aggregateAccountBalances(adjLines, branch.accounts);
    const trialBalance = calculateTrialBalance(adjBalances);

    // Laporan Laba Rugi
    const incomeStatement = calculateIncomeStatement(adjBalances);

    // Neraca
    const balanceSheet = calculateBalanceSheet(adjBalances, incomeStatement.netIncome);

    // Post-closing (setelah penutup: semua including PENUTUP)
    const closingBalances = aggregateAccountBalances(allLines, branch.accounts);
    const postClosingTB = calculateTrialBalance(closingBalances);

    const branchName = branch.name;
    const businessName = branch.business.name;
    const apiKey = branch.apiKey;

    return (
        <div className="flex flex-col h-[calc(100vh-5rem)] lg:h-[calc(100vh-3rem)] max-w-7xl mx-auto gap-3 overflow-hidden">
            {/* Header — compact */}
            <div className="flex-shrink-0">
                <Link
                    href={`/businesses/${id}`}
                    className="flex items-center gap-2 text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white text-sm mb-2 w-fit transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" /> {businessName}
                </Link>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-3 mb-0.5">
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                                <h1 className="text-lg font-bold text-slate-900 dark:text-white">{branchName}</h1>
                            </div>
                            <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px]">
                                {branch.isActive ? "Aktif" : "Nonaktif"}
                            </Badge>
                        </div>
                        <p className="text-slate-600 dark:text-slate-500 text-xs">{businessName} · {branch.address ?? "Alamat belum diset"}</p>
                    </div>
                    {/* API Key */}
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs">
                        <Key className="w-3 h-3 text-slate-600 dark:text-slate-500 flex-shrink-0" />
                        <span className="text-slate-600 dark:text-slate-500 font-medium">API Key:</span>
                        <code className="text-indigo-600 dark:text-indigo-400 font-mono truncate max-w-[160px]" title={apiKey}>{apiKey}</code>
                    </div>
                </div>
            </div>

            {/* Insight Cards */}
            <div className="flex-shrink-0">
                <BranchInsightCards
                    totalRevenue={incomeStatement.totalRevenue}
                    totalExpense={incomeStatement.totalExpense}
                    netIncome={incomeStatement.netIncome}
                    totalEntries={journalEntries.length}
                    totalAssets={balanceSheet.totalAssets}
                />
            </div>

            {/* Accounting Tabs — fills remaining space */}
            <BranchAccountingTabs
                branchName={branchName}
                businessName={businessName}
                journalEntries={journalEntries}
                ledgerByAccount={ledgerByAccount}
                trialBalance={trialBalance}
                postClosingTrialBalance={postClosingTB}
                incomeStatement={incomeStatement}
                balanceSheet={balanceSheet}
                accounts={branch.accounts}
            />
        </div>
    );
}

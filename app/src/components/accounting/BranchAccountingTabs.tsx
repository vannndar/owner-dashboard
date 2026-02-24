"use client";

import { useState, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JournalTable } from "./JournalTable";
import { LedgerView } from "./LedgerView";
import { TrialBalanceTable } from "./TrialBalanceTable";
import { IncomeStatementView } from "./IncomeStatementView";
import { BalanceSheetView } from "./BalanceSheetView";
import { ChartOfAccountsTable } from "./ChartOfAccountsTable";
import { DateFilter, type DateFilterState } from "./DateFilter";
import type { TrialBalanceLine, IncomeStatementData, BalanceSheetData } from "@/lib/accounting/reports";
import type { LedgerLine } from "@/lib/accounting/ledger";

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
    type: string;
    normalBalance: string;
}

interface Props {
    branchName: string;
    businessName: string;
    journalEntries: JournalEntry[];
    ledgerByAccount: Record<string, LedgerAccount>;
    trialBalance: TrialBalanceLine[];
    postClosingTrialBalance: TrialBalanceLine[];
    incomeStatement: IncomeStatementData;
    balanceSheet: BalanceSheetData;
    accounts: Account[];
}

function filterByDate<T extends { rawDate?: string }>(
    items: T[],
    dateFilter: DateFilterState
): T[] {
    if (dateFilter.mode === "all") return items;

    const { from, to } = dateFilter;
    if (!from) return items;

    return items.filter((item) => {
        const raw = item.rawDate;
        if (!raw) return true;
        // Compare date-only (YYYY-MM-DD) to avoid timezone issues
        const dateOnly = raw.slice(0, 10); // "2026-01-15T..." → "2026-01-15"
        if (to) {
            return dateOnly >= from && dateOnly <= to;
        }
        return dateOnly === from;
    });
}

export function BranchAccountingTabs({
    branchName,
    businessName,
    journalEntries,
    ledgerByAccount,
    trialBalance,
    postClosingTrialBalance,
    incomeStatement,
    balanceSheet,
    accounts,
}: Props) {
    const [activeTab, setActiveTab] = useState("journal");
    const [dateFilter, setDateFilter] = useState<DateFilterState>({ mode: "all" });

    // Apply date filter to journal entries
    const filteredJournal = useMemo(
        () => filterByDate(journalEntries, dateFilter),
        [journalEntries, dateFilter]
    );

    // Apply date filter to ledger lines (rawDate is available on LedgerLine)
    const filteredLedger = useMemo(() => {
        if (dateFilter.mode === "all") return ledgerByAccount;

        const result: Record<string, LedgerAccount> = {};
        for (const [code, account] of Object.entries(ledgerByAccount)) {
            const filteredLines = filterByDate(account.lines, dateFilter);
            if (filteredLines.length > 0) {
                // Recalculate running balance for filtered lines
                let balance = 0;
                const rebalancedLines = filteredLines.map((line) => {
                    balance += line.debit - line.credit;
                    return { ...line, balance };
                });
                result[code] = { ...account, lines: rebalancedLines };
            } else {
                result[code] = { ...account, lines: [] };
            }
        }
        return result;
    }, [ledgerByAccount, dateFilter]);

    return (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 min-h-0 flex flex-col">
            <TabsList className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full overflow-x-auto flex-nowrap h-auto p-1 gap-1 justify-start flex-shrink-0">
                {[
                    { value: "journal", label: "Jurnal Umum" },
                    { value: "ledger", label: "Buku Besar" },
                    { value: "trial-balance", label: "Neraca Saldo" },
                    { value: "income", label: "Laba Rugi" },
                    { value: "balance", label: "Neraca" },
                    { value: "accounts", label: "Daftar Akun" },
                ].map((tab) => (
                    <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="data-[state=active]:bg-indigo-50 dark:data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-600 dark:data-[state=active]:text-indigo-400 text-slate-600 dark:text-slate-500 text-xs font-medium px-3 py-2 rounded-md whitespace-nowrap transition-all"
                    >
                        {tab.label}
                    </TabsTrigger>
                ))}
            </TabsList>

            <TabsContent value="journal" className="mt-2 flex-1 min-h-0 overflow-auto">
                <JournalTable entries={filteredJournal} branchName={branchName} dateFilter={dateFilter} onDateFilterChange={setDateFilter} />
            </TabsContent>

            <TabsContent value="ledger" className="mt-2 flex-1 min-h-0 overflow-auto">
                <LedgerView accounts={accounts} ledgerByAccount={filteredLedger} branchName={branchName} />
            </TabsContent>

            <TabsContent value="trial-balance" className="mt-2 flex-1 min-h-0 overflow-auto">
                <TrialBalanceTable
                    adjusted={trialBalance}
                    postClosing={postClosingTrialBalance}
                    branchName={branchName}
                />
            </TabsContent>

            <TabsContent value="income" className="mt-2 flex-1 min-h-0 overflow-auto">
                <IncomeStatementView data={incomeStatement} branchName={branchName} />
            </TabsContent>

            <TabsContent value="balance" className="mt-2 flex-1 min-h-0 overflow-auto">
                <BalanceSheetView data={balanceSheet} branchName={branchName} />
            </TabsContent>

            <TabsContent value="accounts" className="mt-2 flex-1 min-h-0 overflow-auto">
                <ChartOfAccountsTable accounts={accounts} branchName={branchName} />
            </TabsContent>
        </Tabs>
    );
}

"use client";

import { useState, useMemo } from "react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { JournalTable } from "./JournalTable";
import { LedgerView } from "./LedgerView";
import { TrialBalanceTable } from "./TrialBalanceTable";
import { IncomeStatementView } from "./IncomeStatementView";
import { BalanceSheetView } from "./BalanceSheetView";
import { ChartOfAccountsTable } from "./ChartOfAccountsTable";
import type { DateFilterState } from "./DateFilter";
import type { TrialBalanceLine, IncomeStatementData, BalanceSheetData } from "@/lib/accounting/reports";
import type { LedgerLine } from "@/lib/accounting/ledger";
import { SegmentTabs } from "@/components/ui/SegmentTabs";
import type { UiDensity } from "@/lib/ui/types";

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
    type: "ASET" | "LIABILITAS" | "EKUITAS" | "PENDAPATAN" | "BEBAN" | "KONTRA_ASET";
    normalBalance: string;
}

interface Props {
    branchName: string;
    journalEntries: JournalEntry[];
    ledgerByAccount: Record<string, LedgerAccount>;
    trialBalance: TrialBalanceLine[];
    postClosingTrialBalance: TrialBalanceLine[];
    incomeStatement: IncomeStatementData;
    balanceSheet: BalanceSheetData;
    accounts: Account[];
    density?: UiDensity;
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
    journalEntries,
    ledgerByAccount,
    trialBalance,
    postClosingTrialBalance,
    incomeStatement,
    balanceSheet,
    accounts,
    density = "comfortable",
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
            <div className="mb-2 flex-shrink-0 overflow-x-auto">
                <SegmentTabs
                    value={activeTab}
                    onChange={setActiveTab}
                    items={[
                        { value: "journal", label: "Jurnal Umum" },
                        { value: "ledger", label: "Buku Besar" },
                        { value: "trial-balance", label: "Neraca Saldo" },
                        { value: "income", label: "Laba Rugi" },
                        { value: "balance", label: "Neraca" },
                        { value: "accounts", label: "Daftar Akun" },
                    ]}
                    className="min-w-max"
                />
            </div>

            <TabsContent value="journal" className="mt-0 flex-1 min-h-0 overflow-auto animate-in fade-in slide-in-from-bottom-1 duration-150">
                <JournalTable entries={filteredJournal} branchName={branchName} dateFilter={dateFilter} onDateFilterChange={setDateFilter} density={density} />
            </TabsContent>

            <TabsContent value="ledger" className="mt-0 flex-1 min-h-0 overflow-auto animate-in fade-in slide-in-from-bottom-1 duration-150">
                <LedgerView accounts={accounts} ledgerByAccount={filteredLedger} branchName={branchName} density={density} />
            </TabsContent>

            <TabsContent value="trial-balance" className="mt-0 flex-1 min-h-0 overflow-auto animate-in fade-in slide-in-from-bottom-1 duration-150">
                <TrialBalanceTable
                    adjusted={trialBalance}
                    postClosing={postClosingTrialBalance}
                    branchName={branchName}
                    density={density}
                />
            </TabsContent>

            <TabsContent value="income" className="mt-0 flex-1 min-h-0 overflow-auto animate-in fade-in slide-in-from-bottom-1 duration-150">
                <IncomeStatementView data={incomeStatement} branchName={branchName} />
            </TabsContent>

            <TabsContent value="balance" className="mt-0 flex-1 min-h-0 overflow-auto animate-in fade-in slide-in-from-bottom-1 duration-150">
                <BalanceSheetView data={balanceSheet} branchName={branchName} />
            </TabsContent>

            <TabsContent value="accounts" className="mt-0 flex-1 min-h-0 overflow-auto animate-in fade-in slide-in-from-bottom-1 duration-150">
                <ChartOfAccountsTable accounts={accounts} branchName={branchName} />
            </TabsContent>
        </Tabs>
    );
}

"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JournalTable } from "./JournalTable";
import { LedgerView } from "./LedgerView";
import { TrialBalanceTable } from "./TrialBalanceTable";
import { IncomeStatementView } from "./IncomeStatementView";
import { BalanceSheetView } from "./BalanceSheetView";
import { ChartOfAccountsTable } from "./ChartOfAccountsTable";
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
                <JournalTable entries={journalEntries} branchName={branchName} />
            </TabsContent>

            <TabsContent value="ledger" className="mt-2 flex-1 min-h-0 overflow-auto">
                <LedgerView accounts={accounts} ledgerByAccount={ledgerByAccount} branchName={branchName} />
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


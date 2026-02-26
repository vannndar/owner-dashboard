import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTransactionsFromJournal,
  summarizeTransactions,
} from "@/lib/accounting/transactions";
import type { BranchAccount, BranchJournalEntry } from "@/lib/accounting/branch-workspace";

const accounts: BranchAccount[] = [
  { code: "1110", name: "Kas", type: "ASET", normalBalance: "DEBIT" },
  { code: "4110", name: "Pendapatan Laundry", type: "PENDAPATAN", normalBalance: "KREDIT" },
  { code: "6200", name: "Beban Utilitas", type: "BEBAN", normalBalance: "DEBIT" },
];

const entries: BranchJournalEntry[] = [
  {
    id: "e-1",
    rawDate: "2026-02-24",
    date: "24/02/26",
    referenceNo: "JV-001",
    entryType: "UMUM",
    description: "Pendapatan tunai",
    source: "SYNC",
    createdByUserId: null,
    lines: [
      { accountCode: "1110", accountName: "Kas", ref: "1110", debit: 250000, credit: 0 },
      { accountCode: "4110", accountName: "Pendapatan Laundry", ref: "4110", debit: 0, credit: 250000 },
    ],
  },
  {
    id: "e-2",
    rawDate: "2026-02-23",
    date: "23/02/26",
    referenceNo: "JV-002",
    entryType: "UMUM",
    description: "Bayar utilitas",
    source: "SYNC",
    createdByUserId: null,
    lines: [
      { accountCode: "6200", accountName: "Beban Utilitas", ref: "6200", debit: 120000, credit: 0 },
      { accountCode: "1110", accountName: "Kas", ref: "1110", debit: 0, credit: 120000 },
    ],
  },
  {
    id: "e-3",
    rawDate: "2026-02-22",
    date: "22/02/26",
    referenceNo: "ADJ-001",
    entryType: "PENYESUAIAN",
    description: "Akrual",
    source: "MANUAL",
    createdByUserId: "user-1",
    lines: [
      { accountCode: "6200", accountName: "Beban Utilitas", ref: "6200", debit: 10000, credit: 0 },
      { accountCode: "1110", accountName: "Kas", ref: "1110", debit: 0, credit: 10000 },
    ],
  },
];

test("buildTransactionsFromJournal includes only UMUM entries", () => {
  const transactions = buildTransactionsFromJournal(entries, accounts);
  assert.equal(transactions.length, 2);
  assert.ok(transactions.every((tx) => tx.entryType === "UMUM"));
});

test("buildTransactionsFromJournal computes inflow and outflow by account type impact", () => {
  const transactions = buildTransactionsFromJournal(entries, accounts);

  const incomeTx = transactions.find((tx) => tx.referenceNo === "JV-001");
  const expenseTx = transactions.find((tx) => tx.referenceNo === "JV-002");

  assert.equal(incomeTx?.kind, "INFLOW");
  assert.equal(incomeTx?.amount, 250000);
  assert.equal(expenseTx?.kind, "OUTFLOW");
  assert.equal(expenseTx?.amount, 120000);
});

test("summarizeTransactions returns inflow/outflow/net totals", () => {
  const summary = summarizeTransactions(buildTransactionsFromJournal(entries, accounts));
  assert.equal(summary.totalInflow, 250000);
  assert.equal(summary.totalOutflow, 120000);
  assert.equal(summary.netFlow, 130000);
});

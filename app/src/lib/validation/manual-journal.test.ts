import test from "node:test";
import assert from "node:assert/strict";
import {
  makeDefaultManualReference,
  validateManualJournalInput,
} from "@/lib/validation/manual-journal";

test("validateManualJournalInput accepts balanced manual adjustment", () => {
  const result = validateManualJournalInput({
    branchId: "branch-1",
    entryDate: "2026-02-25",
    referenceNo: "ADJ-20260225-001",
    entryType: "PENYESUAIAN",
    description: "Akrual beban listrik",
    lines: [
      {
        accountCode: "6200",
        accountName: "Utilities",
        ref: "6200",
        debit: 200000,
        credit: 0,
      },
      {
        accountCode: "2100",
        accountName: "Utang Beban",
        ref: "2100",
        debit: 0,
        credit: 200000,
      },
    ],
  });

  assert.equal(result.valid, true);
  assert.equal(result.value?.entryType, "PENYESUAIAN");
});

test("validateManualJournalInput rejects unbalanced lines", () => {
  const result = validateManualJournalInput({
    branchId: "branch-1",
    entryDate: "2026-02-25",
    referenceNo: "ADJ-20260225-002",
    entryType: "PENYESUAIAN",
    description: null,
    lines: [
      {
        accountCode: "6200",
        accountName: "Utilities",
        ref: null,
        debit: 210000,
        credit: 0,
      },
      {
        accountCode: "2100",
        accountName: "Utang Beban",
        ref: null,
        debit: 0,
        credit: 200000,
      },
    ],
  });

  assert.equal(result.valid, false);
  assert.match(result.error ?? "", /Total debit/);
});

test("validateManualJournalInput rejects UMUM for manual input", () => {
  const result = validateManualJournalInput({
    branchId: "branch-1",
    entryDate: "2026-02-25",
    referenceNo: "JV-20260225-001",
    entryType: "UMUM",
    description: null,
    lines: [
      {
        accountCode: "1110",
        accountName: "Kas",
        ref: null,
        debit: 100000,
        credit: 0,
      },
      {
        accountCode: "4110",
        accountName: "Pendapatan",
        ref: null,
        debit: 0,
        credit: 100000,
      },
    ],
  });

  assert.equal(result.valid, false);
  assert.match(result.error ?? "", /hanya boleh PENYESUAIAN atau PENUTUP/i);
});

test("makeDefaultManualReference uses entry type prefix and date stamp", () => {
  assert.equal(makeDefaultManualReference("PENYESUAIAN", "2026-02-25"), "ADJ-20260225");
  assert.equal(makeDefaultManualReference("PENUTUP", "2026-02-25"), "CLS-20260225");
});

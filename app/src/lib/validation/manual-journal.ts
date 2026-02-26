import type { Enums } from "@/lib/supabase/types";

export interface ManualJournalLineInput {
  accountCode: string;
  accountName: string;
  ref: string | null;
  debit: number;
  credit: number;
}

export interface ManualJournalInput {
  branchId: string;
  entryDate: string;
  referenceNo: string;
  entryType: Enums<"entry_type">;
  description: string | null;
  lines: ManualJournalLineInput[];
}

export interface ValidationResult<T> {
  valid: boolean;
  value?: T;
  error?: string;
}

const ALLOWED_MANUAL_TYPES: Enums<"entry_type">[] = ["PENYESUAIAN", "PENUTUP"];

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function toPositiveNumber(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  return Number(value.toFixed(2));
}

export function validateManualJournalInput(input: ManualJournalInput): ValidationResult<ManualJournalInput> {
  const branchId = input.branchId.trim();
  const referenceNo = normalizeWhitespace(input.referenceNo);
  const description = input.description ? normalizeWhitespace(input.description) : null;

  if (!branchId) return { valid: false, error: "Cabang tidak valid." };
  if (!isIsoDate(input.entryDate)) return { valid: false, error: "Tanggal entri tidak valid (format YYYY-MM-DD)." };
  if (!ALLOWED_MANUAL_TYPES.includes(input.entryType)) {
    return { valid: false, error: "Manual entry hanya boleh PENYESUAIAN atau PENUTUP." };
  }
  if (!referenceNo) return { valid: false, error: "Nomor referensi wajib diisi." };
  if (referenceNo.length > 60) return { valid: false, error: "Nomor referensi maksimal 60 karakter." };
  if (description && description.length > 240) return { valid: false, error: "Deskripsi maksimal 240 karakter." };
  if (input.lines.length < 2) return { valid: false, error: "Minimal harus ada 2 baris jurnal." };

  let totalDebit = 0;
  let totalCredit = 0;
  let debitLines = 0;
  let creditLines = 0;
  const normalizedLines: ManualJournalLineInput[] = [];

  for (const [index, line] of input.lines.entries()) {
    const accountCode = normalizeWhitespace(line.accountCode);
    const accountName = normalizeWhitespace(line.accountName);
    const ref = line.ref ? normalizeWhitespace(line.ref) : null;
    const debit = toPositiveNumber(line.debit);
    const credit = toPositiveNumber(line.credit);

    if (!accountCode) return { valid: false, error: `Baris ${index + 1}: kode akun wajib diisi.` };
    if (!accountName) return { valid: false, error: `Baris ${index + 1}: nama akun wajib diisi.` };
    if ((debit > 0 && credit > 0) || (debit <= 0 && credit <= 0)) {
      return { valid: false, error: `Baris ${index + 1}: isi salah satu debit/kredit.` };
    }

    if (debit > 0) debitLines += 1;
    if (credit > 0) creditLines += 1;
    totalDebit += debit;
    totalCredit += credit;

    normalizedLines.push({
      accountCode,
      accountName,
      ref: ref ?? accountCode,
      debit,
      credit,
    });
  }

  if (debitLines === 0 || creditLines === 0) {
    return { valid: false, error: "Jurnal harus memiliki sisi debit dan kredit." };
  }
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    return {
      valid: false,
      error: `Total debit (${totalDebit.toFixed(2)}) harus sama dengan total kredit (${totalCredit.toFixed(2)}).`,
    };
  }

  return {
    valid: true,
    value: {
      branchId,
      entryDate: input.entryDate,
      referenceNo,
      entryType: input.entryType,
      description,
      lines: normalizedLines,
    },
  };
}

export function makeDefaultManualReference(entryType: Enums<"entry_type">, date: string): string {
  const dayStamp = date.replaceAll("-", "");
  const prefix = entryType === "PENYESUAIAN" ? "ADJ" : "CLS";
  return `${prefix}-${dayStamp}`;
}

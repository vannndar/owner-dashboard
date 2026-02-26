"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";
import { logAuditEvent } from "@/lib/security/audit-log";
import { rebuildDailyMetricsForBranch } from "@/lib/accounting/daily-metrics";
import {
  makeDefaultManualReference,
  validateManualJournalInput,
  type ManualJournalLineInput,
} from "@/lib/validation/manual-journal";
import type { Enums } from "@/lib/supabase/types";

export interface ManualJournalActionState {
  ok: boolean;
  error: string | null;
  createdEntryId: string | null;
}

export const initialManualJournalActionState: ManualJournalActionState = {
  ok: false,
  error: null,
  createdEntryId: null,
};

function parseLines(raw: unknown): ManualJournalLineInput[] | null {
  if (!Array.isArray(raw)) return null;
  const lines: ManualJournalLineInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const record = item as Record<string, unknown>;
    lines.push({
      accountCode: typeof record.accountCode === "string" ? record.accountCode : "",
      accountName: typeof record.accountName === "string" ? record.accountName : "",
      ref: typeof record.ref === "string" ? record.ref : null,
      debit: typeof record.debit === "number" ? record.debit : Number(record.debit ?? 0),
      credit: typeof record.credit === "number" ? record.credit : Number(record.credit ?? 0),
    });
  }
  return lines;
}

export async function createManualJournalEntryAction(
  _prevState: ManualJournalActionState,
  formData: FormData
): Promise<ManualJournalActionState> {
  const user = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();

  const businessId = String(formData.get("businessId") ?? "").trim();
  const branchId = String(formData.get("branchId") ?? "").trim();
  const entryDate = String(formData.get("entryDate") ?? "").trim();
  const rawEntryType = String(formData.get("entryType") ?? "").trim();
  const entryType: Enums<"entry_type"> =
    rawEntryType === "PENYESUAIAN" || rawEntryType === "PENUTUP" ? rawEntryType : "PENYESUAIAN";
  const referenceNoInput = String(formData.get("referenceNo") ?? "").trim();
  const referenceNo = referenceNoInput || makeDefaultManualReference(entryType, entryDate);
  const descriptionInput = String(formData.get("description") ?? "").trim();
  const description = descriptionInput || null;

  const rawLines = String(formData.get("linesJson") ?? "[]");
  let parsedLines: ManualJournalLineInput[] | null = null;
  try {
    parsedLines = parseLines(JSON.parse(rawLines) as unknown);
  } catch {
    parsedLines = null;
  }

  if (!parsedLines) {
    return {
      ok: false,
      error: "Format baris jurnal tidak valid.",
      createdEntryId: null,
    };
  }

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id,business_id")
    .eq("id", branchId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (branchError) {
    return {
      ok: false,
      error: branchError.message,
      createdEntryId: null,
    };
  }
  if (!branch) {
    return {
      ok: false,
      error: "Cabang tidak ditemukan atau tidak dapat diakses.",
      createdEntryId: null,
    };
  }

  const sourceProbe = await supabase
    .from("journal_entries")
    .select("id,source,created_by_user_id")
    .limit(1);
  if (sourceProbe.error?.code === "42703") {
    return {
      ok: false,
      error:
        "Fitur jurnal manual belum aktif di database. Jalankan migrasi 20260227_add_journal_entry_source_and_creator.sql terlebih dahulu.",
      createdEntryId: null,
    };
  }
  if (sourceProbe.error) {
    return {
      ok: false,
      error: sourceProbe.error.message,
      createdEntryId: null,
    };
  }

  const validated = validateManualJournalInput({
    branchId,
    entryDate,
    referenceNo,
    entryType,
    description,
    lines: parsedLines,
  });
  if (!validated.valid || !validated.value) {
    return {
      ok: false,
      error: validated.error ?? "Data jurnal manual tidak valid.",
      createdEntryId: null,
    };
  }

  const accountCodes = [...new Set(validated.value.lines.map((line) => line.accountCode))];
  const { data: accounts, error: accountError } = await supabase
    .from("accounts")
    .select("code,name,is_active")
    .eq("branch_id", branch.id)
    .in("code", accountCodes);

  if (accountError) {
    return {
      ok: false,
      error: accountError.message,
      createdEntryId: null,
    };
  }

  const accountMap = new Map<string, { name: string; isActive: boolean }>();
  for (const account of accounts ?? []) {
    accountMap.set(account.code, { name: account.name, isActive: account.is_active });
  }
  for (const code of accountCodes) {
    const account = accountMap.get(code);
    if (!account) {
      return {
        ok: false,
        error: `Akun ${code} tidak ditemukan di cabang ini.`,
        createdEntryId: null,
      };
    }
    if (!account.isActive) {
      return {
        ok: false,
        error: `Akun ${code} tidak aktif.`,
        createdEntryId: null,
      };
    }
  }

  const { data: existingEntry, error: existingError } = await supabase
    .from("journal_entries")
    .select("id")
    .eq("branch_id", branch.id)
    .eq("reference_no", validated.value.referenceNo)
    .eq("entry_date", validated.value.entryDate)
    .maybeSingle();
  if (existingError) {
    return {
      ok: false,
      error: existingError.message,
      createdEntryId: null,
    };
  }
  if (existingEntry) {
    return {
      ok: false,
      error: "Nomor referensi sudah digunakan pada tanggal yang sama.",
      createdEntryId: null,
    };
  }

  const { data: createdEntry, error: insertEntryError } = await supabase
    .from("journal_entries")
    .insert({
      branch_id: branch.id,
      entry_date: validated.value.entryDate,
      reference_no: validated.value.referenceNo,
      entry_type: validated.value.entryType,
      description: validated.value.description,
      source: "MANUAL",
      created_by_user_id: user.id,
    })
    .select("id")
    .single();
  if (insertEntryError || !createdEntry) {
    return {
      ok: false,
      error: insertEntryError?.message ?? "Gagal membuat jurnal manual.",
      createdEntryId: null,
    };
  }

  const { error: insertLineError } = await supabase.from("journal_lines").insert(
    validated.value.lines.map((line) => ({
      entry_id: createdEntry.id,
      account_code: line.accountCode,
      account_name: accountMap.get(line.accountCode)?.name ?? line.accountName,
      ref: line.ref ?? line.accountCode,
      debit: line.debit,
      credit: line.credit,
    }))
  );
  if (insertLineError) {
    return {
      ok: false,
      error: insertLineError.message,
      createdEntryId: null,
    };
  }

  try {
    await rebuildDailyMetricsForBranch(supabase, branch.id, validated.value.entryDate, validated.value.entryDate);
  } catch {
    // Non-blocking for manual posting success.
  }

  await logAuditEvent({
    actorUserId: user.id,
    branchId: branch.id,
    eventType: "create_manual_journal_entry",
    payload: {
      businessId,
      branchId: branch.id,
      entryId: createdEntry.id,
      referenceNo: validated.value.referenceNo,
      entryType: validated.value.entryType,
      entryDate: validated.value.entryDate,
    },
  });

  const basePath = `/businesses/${businessId}/branches/${branch.id}`;
  revalidatePath(basePath);
  revalidatePath(`${basePath}/dashboard`);
  revalidatePath(`${basePath}/transactions`);
  revalidatePath(`${basePath}/journal-entries`);
  revalidatePath(`${basePath}/ledger`);
  revalidatePath(`${basePath}/chart-of-accounts`);
  revalidatePath(`${basePath}/reports`);
  revalidatePath("/dashboard");
  revalidatePath(`/businesses/${businessId}`);

  return {
    ok: true,
    error: null,
    createdEntryId: createdEntry.id,
  };
}

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hashApiKey } from "@/lib/security/api-key";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { rebuildDailyMetricsForBranch } from "@/lib/accounting/daily-metrics";
import { isManualSyncConflict } from "@/lib/accounting/sync-policy";
import { logAuditEvent } from "@/lib/security/audit-log";
import type { Database, Enums } from "@/lib/supabase/types";

interface RawLine {
  account_code: string;
  account_name: string;
  ref?: string;
  debit?: number;
  credit?: number;
}

interface RawEntry {
  date: string;
  reference_no: string;
  entry_type?: Enums<"entry_type">;
  description?: string;
  lines: RawLine[];
}

function normalizeDate(value: string): string {
  return value.slice(0, 10);
}

export async function POST(req: NextRequest) {
  const rawApiKey = req.headers.get("X-API-Key");
  if (!rawApiKey) {
    return NextResponse.json({ error: "Missing X-API-Key header" }, { status: 401 });
  }

  const keyHash = hashApiKey(rawApiKey);
  if (!(await enforceRateLimit(`sync-journal:${keyHash}`, 120, 60_000))) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const supabase = createSupabaseAdminClient();

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id,is_active,business_id")
    .eq("api_key_hash", keyHash)
    .maybeSingle();

  if (branchError) return NextResponse.json({ error: branchError.message }, { status: 400 });
  if (!branch || !branch.is_active) {
    return NextResponse.json({ error: "Invalid or inactive API Key" }, { status: 403 });
  }

  let body: { entries: RawEntry[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { entries } = body;
  if (!Array.isArray(entries) || entries.length === 0) {
    return NextResponse.json({ error: "entries must be a non-empty array" }, { status: 400 });
  }

  const errors: string[] = [];
  const syncedDates: string[] = [];
  let synced = 0;
  let hasManualCollision = false;
  const sourceProbe = await supabase.from("journal_entries").select("id,source").limit(1);
  const supportsSourceColumns = sourceProbe.error?.code === "42703" ? false : true;
  if (sourceProbe.error && sourceProbe.error.code !== "42703") {
    return NextResponse.json({ error: sourceProbe.error.message }, { status: 400 });
  }

  for (const entry of entries) {
    const totalDebit = entry.lines.reduce((sum, line) => sum + (line.debit ?? 0), 0);
    const totalCredit = entry.lines.reduce((sum, line) => sum + (line.credit ?? 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      errors.push(`${entry.reference_no}: total debit (${totalDebit}) != kredit (${totalCredit})`);
      continue;
    }

    const entryDate = normalizeDate(entry.date);

    const { data: existing, error: findError } = await supabase
      .from("journal_entries")
      .select(supportsSourceColumns ? "id,source" : "id")
      .eq("branch_id", branch.id)
      .eq("reference_no", entry.reference_no)
      .eq("entry_date", entryDate)
      .maybeSingle();

    if (findError) {
      errors.push(`${entry.reference_no}: ${findError.message}`);
      continue;
    }

    const existingRow = existing as { id: string; source?: Enums<"entry_source"> } | null;
    let entryId = existingRow?.id;

    if (supportsSourceColumns && isManualSyncConflict(existingRow?.source)) {
      hasManualCollision = true;
      errors.push(
        `${entry.reference_no}: konflik dengan jurnal manual. Gunakan referensi berbeda atau kelola lewat modul jurnal manual.`
      );
      continue;
    }

    if (existingRow) {
      const updatePayload: Database["public"]["Tables"]["journal_entries"]["Update"] = {
        entry_type: entry.entry_type ?? "UMUM",
        description: entry.description ?? null,
      };
      if (supportsSourceColumns) {
        updatePayload.source = "SYNC";
        updatePayload.created_by_user_id = null;
      }

      const { error: updateError } = await supabase
        .from("journal_entries")
        .update(updatePayload)
        .eq("id", existingRow.id);

      if (updateError) {
        errors.push(`${entry.reference_no}: ${updateError.message}`);
        continue;
      }

      const { error: deleteError } = await supabase
        .from("journal_lines")
        .delete()
        .eq("entry_id", existingRow.id);

      if (deleteError) {
        errors.push(`${entry.reference_no}: ${deleteError.message}`);
        continue;
      }
    } else {
      const insertPayload: Database["public"]["Tables"]["journal_entries"]["Insert"] = {
        branch_id: branch.id,
        entry_date: entryDate,
        reference_no: entry.reference_no,
        entry_type: entry.entry_type ?? "UMUM",
        description: entry.description ?? null,
      };
      if (supportsSourceColumns) {
        insertPayload.source = "SYNC";
        insertPayload.created_by_user_id = null;
      }

      const { data: created, error: createError } = await supabase
        .from("journal_entries")
        .insert(insertPayload)
        .select("id")
        .single();

      if (createError || !created) {
        errors.push(`${entry.reference_no}: ${createError?.message ?? "Failed to create entry"}`);
        continue;
      }

      entryId = created.id;
    }

    const { error: lineInsertError } = await supabase.from("journal_lines").insert(
      entry.lines.map((line) => ({
        entry_id: entryId as string,
        account_code: line.account_code,
        account_name: line.account_name,
        ref: line.ref ?? line.account_code,
        debit: line.debit ?? 0,
        credit: line.credit ?? 0,
      }))
    );

    if (lineInsertError) {
      errors.push(`${entry.reference_no}: ${lineInsertError.message}`);
      continue;
    }

    synced += 1;
    syncedDates.push(entryDate);
  }

  if (syncedDates.length > 0) {
    const sortedDates = [...syncedDates].sort();
    const from = sortedDates[0];
    const to = sortedDates[sortedDates.length - 1];
    try {
      await rebuildDailyMetricsForBranch(supabase, branch.id, from, to);
    } catch (error) {
      console.error(
        JSON.stringify({
          route: "/api/v1/sync/journal",
          branchId: branch.id,
          message: "Failed to rebuild daily metrics",
          error: error instanceof Error ? error.message : "unknown",
        })
      );
    }
  }

  await logAuditEvent({
    branchId: branch.id,
    eventType: "sync_journal",
    payload: {
      synced,
      errors: errors.length,
      references: entries.map((entry) => entry.reference_no),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/businesses");
  revalidatePath(`/businesses/${branch.business_id}`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}/dashboard`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}/transactions`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}/journal-entries`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}/ledger`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}/chart-of-accounts`);
  revalidatePath(`/businesses/${branch.business_id}/branches/${branch.id}/reports`);

  console.info(
    JSON.stringify({
      route: "/api/v1/sync/journal",
      branchId: branch.id,
      synced,
      errors: errors.length,
      timestamp: new Date().toISOString(),
    })
  );

  if (hasManualCollision) {
    return NextResponse.json(
      {
        success: false,
        code: "MANUAL_ENTRY_CONFLICT",
        message: "Sebagian data gagal sinkron karena referensi bentrok dengan jurnal manual.",
        synced,
        errors,
      },
      { status: 409 }
    );
  }

  return NextResponse.json({ success: true, synced, errors });
}


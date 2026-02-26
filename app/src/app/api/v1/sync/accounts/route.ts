import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hashApiKey } from "@/lib/security/api-key";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { logAuditEvent } from "@/lib/security/audit-log";
import type { Enums } from "@/lib/supabase/types";

export async function POST(req: NextRequest) {
  const rawApiKey = req.headers.get("X-API-Key");
  if (!rawApiKey) return NextResponse.json({ error: "Missing X-API-Key" }, { status: 401 });

  const keyHash = hashApiKey(rawApiKey);
  if (!(await enforceRateLimit(`sync-accounts:${keyHash}`, 120, 60_000))) {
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

  const { accounts } = await req.json();
  if (!Array.isArray(accounts)) {
    return NextResponse.json({ error: "accounts must be an array" }, { status: 400 });
  }

  let synced = 0;
  for (const acc of accounts as {
    code: string;
    name: string;
    type: Enums<"account_type">;
    normal_balance: Enums<"normal_balance">;
  }[]) {
    const { error } = await supabase.from("accounts").upsert(
      {
        branch_id: branch.id,
        code: acc.code,
        name: acc.name,
        type: acc.type,
        normal_balance: acc.normal_balance,
      },
      {
        onConflict: "branch_id,code",
      }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    synced += 1;
  }

  console.info(
    JSON.stringify({
      route: "/api/v1/sync/accounts",
      branchId: branch.id,
      synced,
      timestamp: new Date().toISOString(),
    })
  );

  await logAuditEvent({
    branchId: branch.id,
    eventType: "sync_accounts",
    payload: { synced },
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

  return NextResponse.json({ success: true, synced });
}


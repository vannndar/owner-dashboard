"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";
import { apiKeyLast4, generateApiKey, hashApiKey } from "@/lib/security/api-key";
import { logAuditEvent } from "@/lib/security/audit-log";

export interface RotateApiKeyActionState {
  ok: boolean;
  error: string | null;
  issuedApiKey: string | null;
}

export const initialRotateApiKeyState: RotateApiKeyActionState = {
  ok: false,
  error: null,
  issuedApiKey: null,
};

export async function rotateBranchApiKeyAction(
  _prevState: RotateApiKeyActionState,
  formData: FormData
): Promise<RotateApiKeyActionState> {
  const branchId = String(formData.get("branchId") ?? "").trim();
  if (!branchId) {
    return {
      ok: false,
      error: "Branch tidak valid.",
      issuedApiKey: null,
    };
  }

  const user = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id,business_id")
    .eq("id", branchId)
    .maybeSingle();

  if (branchError) {
    return { ok: false, error: branchError.message, issuedApiKey: null };
  }
  if (!branch) {
    return { ok: false, error: "Branch tidak ditemukan.", issuedApiKey: null };
  }

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", branch.business_id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (businessError) {
    return { ok: false, error: businessError.message, issuedApiKey: null };
  }
  if (!business) {
    return { ok: false, error: "Akses ditolak.", issuedApiKey: null };
  }

  const plainApiKey = generateApiKey();
  const { error: updateError } = await supabase
    .from("branches")
    .update({
      api_key_hash: hashApiKey(plainApiKey),
      api_key_last4: apiKeyLast4(plainApiKey),
    })
    .eq("id", branch.id);

  if (updateError) {
    return { ok: false, error: updateError.message, issuedApiKey: null };
  }

  await logAuditEvent({
    actorUserId: user.id,
    branchId: branch.id,
    eventType: "rotate_api_key",
    payload: { via: "server_action_settings" },
  });

  revalidatePath("/dashboard");
  revalidatePath("/businesses");
  revalidatePath(`/businesses/${business.id}`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}`);
  revalidatePath("/settings");

  return {
    ok: true,
    error: null,
    issuedApiKey: plainApiKey,
  };
}

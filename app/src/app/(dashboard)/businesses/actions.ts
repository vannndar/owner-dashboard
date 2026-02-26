"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";
import { apiKeyLast4, generateApiKey, hashApiKey } from "@/lib/security/api-key";
import { validateBranchInput, validateBusinessInput } from "@/lib/validation/business";
import { logAuditEvent } from "@/lib/security/audit-log";

export interface CreateBusinessActionState {
  ok: boolean;
  error: string | null;
  businessId: string | null;
}

export interface CreateBranchActionState {
  ok: boolean;
  error: string | null;
  branchId: string | null;
  issuedApiKey: string | null;
}

export const initialCreateBusinessState: CreateBusinessActionState = {
  ok: false,
  error: null,
  businessId: null,
};

export const initialCreateBranchState: CreateBranchActionState = {
  ok: false,
  error: null,
  branchId: null,
  issuedApiKey: null,
};

export async function createBusinessAction(
  _prevState: CreateBusinessActionState,
  formData: FormData
): Promise<CreateBusinessActionState> {
  const user = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();

  const parsed = validateBusinessInput({
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? ""),
  });

  if (!parsed.valid || !parsed.value) {
    return {
      ok: false,
      error: parsed.error ?? "Data bisnis tidak valid.",
      businessId: null,
    };
  }

  const { data: business, error } = await supabase
    .from("businesses")
    .insert({
      owner_id: user.id,
      name: parsed.value.name,
      type: parsed.value.type,
    })
    .select("id")
    .single();

  if (error || !business) {
    return {
      ok: false,
      error: error?.message ?? "Gagal membuat bisnis.",
      businessId: null,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/businesses");
  revalidatePath("/settings");

  await logAuditEvent({
    actorUserId: user.id,
    eventType: "create_business",
    payload: { businessId: business.id, name: parsed.value.name },
  });

  return {
    ok: true,
    error: null,
    businessId: business.id,
  };
}

export async function createBranchAction(
  _prevState: CreateBranchActionState,
  formData: FormData
): Promise<CreateBranchActionState> {
  const user = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();

  const parsed = validateBranchInput({
    businessId: String(formData.get("businessId") ?? ""),
    name: String(formData.get("name") ?? ""),
    address: String(formData.get("address") ?? "").trim() || null,
  });

  if (!parsed.valid || !parsed.value) {
    return {
      ok: false,
      error: parsed.error ?? "Data cabang tidak valid.",
      branchId: null,
      issuedApiKey: null,
    };
  }

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", parsed.value.businessId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (businessError) {
    return {
      ok: false,
      error: businessError.message,
      branchId: null,
      issuedApiKey: null,
    };
  }

  if (!business) {
    return {
      ok: false,
      error: "Bisnis tidak ditemukan.",
      branchId: null,
      issuedApiKey: null,
    };
  }

  const plainApiKey = generateApiKey();
  const { data: branch, error: insertError } = await supabase
    .from("branches")
    .insert({
      business_id: business.id,
      name: parsed.value.name,
      address: parsed.value.address,
      api_key_hash: hashApiKey(plainApiKey),
      api_key_last4: apiKeyLast4(plainApiKey),
    })
    .select("id")
    .single();

  if (insertError || !branch) {
    return {
      ok: false,
      error: insertError?.message ?? "Gagal menambah cabang.",
      branchId: null,
      issuedApiKey: null,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/businesses");
  revalidatePath(`/businesses/${business.id}`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}/dashboard`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}/transactions`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}/journal-entries`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}/ledger`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}/chart-of-accounts`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}/reports`);
  revalidatePath("/settings");

  await logAuditEvent({
    actorUserId: user.id,
    branchId: branch.id,
    eventType: "create_branch",
    payload: { businessId: business.id, name: parsed.value.name },
  });

  return {
    ok: true,
    error: null,
    branchId: branch.id,
    issuedApiKey: plainApiKey,
  };
}

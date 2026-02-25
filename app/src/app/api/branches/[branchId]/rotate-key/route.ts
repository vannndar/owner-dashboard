import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiKeyLast4, generateApiKey, hashApiKey } from "@/lib/security/api-key";
import { logAuditEvent } from "@/lib/security/audit-log";

export async function POST(_req: Request, { params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id,business_id")
    .eq("id", branchId)
    .maybeSingle();

  if (branchError) return NextResponse.json({ error: branchError.message }, { status: 400 });
  if (!branch) return NextResponse.json({ error: "Branch tidak ditemukan" }, { status: 404 });

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", branch.business_id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (businessError) return NextResponse.json({ error: businessError.message }, { status: 400 });
  if (!business) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const plainApiKey = generateApiKey();

  const { error: updateError } = await supabase
    .from("branches")
    .update({
      api_key_hash: hashApiKey(plainApiKey),
      api_key_last4: apiKeyLast4(plainApiKey),
    })
    .eq("id", branch.id);

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });

  await logAuditEvent({
    actorUserId: user.id,
    branchId: branch.id,
    eventType: "rotate_api_key",
    payload: { via: "api_route" },
  });

  revalidatePath("/dashboard");
  revalidatePath("/businesses");
  revalidatePath(`/businesses/${business.id}`);
  revalidatePath(`/businesses/${business.id}/branches/${branch.id}`);
  revalidatePath("/settings");

  return NextResponse.json({ success: true, apiKey: plainApiKey });
}

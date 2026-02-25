import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiKeyLast4, generateApiKey, hashApiKey } from "@/lib/security/api-key";
import { validateBranchInput } from "@/lib/validation/business";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (businessError) return NextResponse.json({ error: businessError.message }, { status: 400 });
  if (!business) return NextResponse.json({ error: "Bisnis tidak ditemukan" }, { status: 404 });

  const body = await req.json();
  const validated = validateBranchInput({
    businessId: business.id,
    name: String(body.name ?? ""),
    address: String(body.address ?? "").trim() || null,
  });
  if (!validated.valid || !validated.value) {
    return NextResponse.json({ error: validated.error ?? "Data cabang tidak valid" }, { status: 400 });
  }

  const plainApiKey = generateApiKey();

  const { data: branch, error } = await supabase
    .from("branches")
    .insert({
      business_id: business.id,
      name: validated.value.name,
      address: validated.value.address,
      api_key_hash: hashApiKey(plainApiKey),
      api_key_last4: apiKeyLast4(plainApiKey),
    })
    .select("id,business_id,name,address,is_active,api_key_last4")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ...branch, apiKey: plainApiKey }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateBusinessInput } from "@/lib/validation/business";

export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const validated = validateBusinessInput({
    name: String(body.name ?? ""),
    type: String(body.type ?? ""),
  });
  if (!validated.valid || !validated.value) {
    return NextResponse.json({ error: validated.error ?? "Data bisnis tidak valid" }, { status: 400 });
  }

  const { data: business, error } = await supabase
    .from("businesses")
    .insert({ owner_id: user.id, name: validated.value.name, type: validated.value.type })
    .select("id,name,type,is_active")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(business, { status: 201 });
}


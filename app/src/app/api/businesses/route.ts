import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, type } = await req.json();
  if (!name || !type) return NextResponse.json({ error: "name dan type wajib diisi" }, { status: 400 });

  const { data: business, error } = await supabase
    .from("businesses")
    .insert({ owner_id: user.id, name, type })
    .select("id,name,type,is_active")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(business, { status: 201 });
}


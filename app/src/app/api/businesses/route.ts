import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { name, type } = await req.json();
    if (!name || !type) return NextResponse.json({ error: "name dan type wajib diisi" }, { status: 400 });

    const business = await prisma.business.create({
        data: { ownerId: session.user.id, name, type },
    });

    return NextResponse.json(business, { status: 201 });
}

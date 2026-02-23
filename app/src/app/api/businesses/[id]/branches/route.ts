import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    // Verifikasi bisnis milik user
    const business = await prisma.business.findFirst({
        where: { id, ownerId: session.user.id },
    });
    if (!business) return NextResponse.json({ error: "Bisnis tidak ditemukan" }, { status: 404 });

    const { name, address } = await req.json();
    if (!name) return NextResponse.json({ error: "name wajib diisi" }, { status: 400 });

    const branch = await prisma.branch.create({
        data: { businessId: business.id, name, address: address ?? null },
    });

    return NextResponse.json(branch, { status: 201 });
}

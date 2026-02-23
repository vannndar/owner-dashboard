import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/v1/sync/accounts
 * Sinkronisasi Chart of Accounts dari aplikasi eksternal
 */
export async function POST(req: NextRequest) {
    const apiKey = req.headers.get("X-API-Key");
    if (!apiKey) return NextResponse.json({ error: "Missing X-API-Key" }, { status: 401 });

    const branch = await prisma.branch.findUnique({ where: { apiKey } });
    if (!branch || !branch.isActive) {
        return NextResponse.json({ error: "Invalid or inactive API Key" }, { status: 403 });
    }

    const { accounts } = await req.json();
    if (!Array.isArray(accounts)) {
        return NextResponse.json({ error: "accounts must be an array" }, { status: 400 });
    }

    let synced = 0;
    for (const acc of accounts) {
        await prisma.account.upsert({
            where: { branchId_code: { branchId: branch.id, code: acc.code } },
            update: { name: acc.name, type: acc.type, normalBalance: acc.normal_balance },
            create: {
                branchId: branch.id,
                code: acc.code,
                name: acc.name,
                type: acc.type,
                normalBalance: acc.normal_balance,
            },
        });
        synced++;
    }

    return NextResponse.json({ success: true, synced });
}

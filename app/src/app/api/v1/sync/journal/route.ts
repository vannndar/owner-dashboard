import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/v1/sync/journal
 * Menerima data journalentry dari aplikasi eksternal
 * Header: X-API-Key: {branch_api_key}
 */
export async function POST(req: NextRequest) {
    const apiKey = req.headers.get("X-API-Key");

    if (!apiKey) {
        return NextResponse.json({ error: "Missing X-API-Key header" }, { status: 401 });
    }

    // Cari branch berdasarkan API Key
    const branch = await prisma.branch.findUnique({ where: { apiKey } });
    if (!branch || !branch.isActive) {
        return NextResponse.json({ error: "Invalid or inactive API Key" }, { status: 403 });
    }

    let body: { entries: RawEntry[] };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { entries } = body;
    if (!Array.isArray(entries) || entries.length === 0) {
        return NextResponse.json({ error: "entries must be a non-empty array" }, { status: 400 });
    }

    const errors: string[] = [];
    let synced = 0;

    for (const entry of entries) {
        // Validasi debit = kredit
        const totalDebit = entry.lines.reduce((s: number, l: RawLine) => s + (l.debit ?? 0), 0);
        const totalCredit = entry.lines.reduce((s: number, l: RawLine) => s + (l.credit ?? 0), 0);
        if (Math.abs(totalDebit - totalCredit) > 0.01) {
            errors.push(`${entry.reference_no}: total debit (${totalDebit}) ≠ kredit (${totalCredit})`);
            continue;
        }

        try {
            const entryDate = new Date(entry.date);

            // Upsert: update jika sudah ada, insert jika belum
            const existing = await prisma.journalEntry.findFirst({
                where: {
                    branchId: branch.id,
                    referenceNo: entry.reference_no,
                    date: entryDate,
                },
            });

            if (existing) {
                // Delete old lines and re-insert
                await prisma.journalLine.deleteMany({ where: { entryId: existing.id } });
                await prisma.journalEntry.update({
                    where: { id: existing.id },
                    data: {
                        entryType: entry.entry_type ?? "UMUM",
                        description: entry.description ?? null,
                        updatedAt: new Date(),
                        lines: {
                            create: entry.lines.map((l: RawLine) => ({
                                accountCode: l.account_code,
                                accountName: l.account_name,
                                ref: l.ref ?? l.account_code,
                                debit: l.debit ?? 0,
                                credit: l.credit ?? 0,
                            })),
                        },
                    },
                });
            } else {
                await prisma.journalEntry.create({
                    data: {
                        branchId: branch.id,
                        date: entryDate,
                        referenceNo: entry.reference_no,
                        entryType: entry.entry_type ?? "UMUM",
                        description: entry.description ?? null,
                        lines: {
                            create: entry.lines.map((l: RawLine) => ({
                                accountCode: l.account_code,
                                accountName: l.account_name,
                                ref: l.ref ?? l.account_code,
                                debit: l.debit ?? 0,
                                credit: l.credit ?? 0,
                            })),
                        },
                    },
                });
            }
            synced++;
        } catch (err) {
            errors.push(`${entry.reference_no}: ${String(err)}`);
        }
    }

    return NextResponse.json({ success: true, synced, errors });
}

interface RawLine {
    account_code: string;
    account_name: string;
    ref?: string;
    debit?: number;
    credit?: number;
}

interface RawEntry {
    date: string;
    reference_no: string;
    entry_type?: string;
    description?: string;
    lines: RawLine[];
}

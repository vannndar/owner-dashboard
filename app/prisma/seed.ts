/**
 * Seed script — buat owner demo + bisnis laundry + data dari journal.md
 * Jalankan: npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts
 * atau: npx tsx prisma/seed.ts
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding database...");

    // 1. Buat user owner demo
    const passwordHash = await bcrypt.hash("password123", 10);
    const user = await prisma.user.upsert({
        where: { email: "owner@laundry.com" },
        update: {},
        create: { name: "Owner Demo", email: "owner@laundry.com", password: passwordHash },
    });
    console.log(`✓ User: ${user.email}`);

    // 2. Buat bisnis
    const business = await prisma.business.upsert({
        where: { id: "biz-laundry-demo" },
        update: {},
        create: { id: "biz-laundry-demo", ownerId: user.id, name: "Laundry Bersih", type: "Laundry" },
    });
    console.log(`✓ Bisnis: ${business.name}`);

    // 3. Buat cabang utama
    const branch = await prisma.branch.upsert({
        where: { id: "branch-utama-demo" },
        update: {},
        create: {
            id: "branch-utama-demo",
            businessId: business.id,
            name: "Cabang Utama",
            address: "Jl. Demo No. 1",
            apiKey: "demo-api-key-laundry-2026",
        },
    });
    console.log(`✓ Cabang: ${branch.name} (API Key: ${branch.apiKey})`);

    // 4. Chart of Accounts (sesuai journal.md)
    const accounts = [
        { code: "111", name: "Kas", type: "ASET", normalBalance: "DEBIT" },
        { code: "113", name: "Piutang Usaha", type: "ASET", normalBalance: "DEBIT" },
        { code: "114", name: "Persediaan Bahan", type: "ASET", normalBalance: "DEBIT" },
        { code: "121", name: "Peralatan Laundry", type: "ASET", normalBalance: "DEBIT" },
        { code: "122", name: "Akumulasi Penyusutan Peralatan", type: "KONTRA_ASET", normalBalance: "KREDIT" },
        { code: "311", name: "Modal", type: "EKUITAS", normalBalance: "KREDIT" },
        { code: "312", name: "Prive", type: "EKUITAS", normalBalance: "DEBIT" },
        { code: "391", name: "Ikhtisar Laba/Rugi", type: "EKUITAS", normalBalance: "KREDIT" },
        { code: "411", name: "Pendapatan Jasa Laundry", type: "PENDAPATAN", normalBalance: "KREDIT" },
        { code: "511", name: "Beban Gaji", type: "BEBAN", normalBalance: "DEBIT" },
        { code: "512", name: "Beban Listrik & Air", type: "BEBAN", normalBalance: "DEBIT" },
        { code: "514", name: "Beban Sewa", type: "BEBAN", normalBalance: "DEBIT" },
        { code: "515", name: "Beban Bahan Laundry", type: "BEBAN", normalBalance: "DEBIT" },
        { code: "516", name: "Beban Penyusutan", type: "BEBAN", normalBalance: "DEBIT" },
    ];

    for (const acc of accounts) {
        await prisma.account.upsert({
            where: { branchId_code: { branchId: branch.id, code: acc.code } },
            update: acc,
            create: { ...acc, branchId: branch.id },
        });
    }
    console.log(`✓ ${accounts.length} akun dibuat`);

    // 5. Jurnal Umum (sesuai journal.md section 3.3)
    const journalEntries = [
        {
            refNo: "JV-01", date: "2026-01-01", type: "UMUM", desc: "Setor modal tunai",
            lines: [{ code: "111", name: "Kas", debit: 30000000, credit: 0 }, { code: "311", name: "Modal", debit: 0, credit: 30000000 }],
        },
        {
            refNo: "JV-02", date: "2026-01-02", type: "UMUM", desc: "Beli peralatan tunai",
            lines: [{ code: "121", name: "Peralatan Laundry", debit: 12000000, credit: 0 }, { code: "111", name: "Kas", debit: 0, credit: 12000000 }],
        },
        {
            refNo: "JV-03", date: "2026-01-03", type: "UMUM", desc: "Bayar sewa tunai",
            lines: [{ code: "514", name: "Beban Sewa", debit: 3000000, credit: 0 }, { code: "111", name: "Kas", debit: 0, credit: 3000000 }],
        },
        {
            refNo: "JV-04", date: "2026-01-04", type: "UMUM", desc: "Beli persediaan bahan tunai",
            lines: [{ code: "114", name: "Persediaan Bahan", debit: 2000000, credit: 0 }, { code: "111", name: "Kas", debit: 0, credit: 2000000 }],
        },
        {
            refNo: "JV-05", date: "2026-01-10", type: "UMUM", desc: "Pendapatan jasa tunai",
            lines: [{ code: "111", name: "Kas", debit: 15000000, credit: 0 }, { code: "411", name: "Pendapatan Jasa Laundry", debit: 0, credit: 15000000 }],
        },
        {
            refNo: "JV-06", date: "2026-01-12", type: "UMUM", desc: "Pendapatan jasa kredit",
            lines: [{ code: "113", name: "Piutang Usaha", debit: 5000000, credit: 0 }, { code: "411", name: "Pendapatan Jasa Laundry", debit: 0, credit: 5000000 }],
        },
        {
            refNo: "JV-07", date: "2026-01-15", type: "UMUM", desc: "Terima pelunasan piutang",
            lines: [{ code: "111", name: "Kas", debit: 3000000, credit: 0 }, { code: "113", name: "Piutang Usaha", debit: 0, credit: 3000000 }],
        },
        {
            refNo: "JV-08", date: "2026-01-20", type: "UMUM", desc: "Bayar gaji tunai",
            lines: [{ code: "511", name: "Beban Gaji", debit: 4000000, credit: 0 }, { code: "111", name: "Kas", debit: 0, credit: 4000000 }],
        },
        {
            refNo: "JV-09", date: "2026-01-25", type: "UMUM", desc: "Bayar listrik & air",
            lines: [{ code: "512", name: "Beban Listrik & Air", debit: 2000000, credit: 0 }, { code: "111", name: "Kas", debit: 0, credit: 2000000 }],
        },
        {
            refNo: "JV-10", date: "2026-01-31", type: "UMUM", desc: "Prive pemilik",
            lines: [{ code: "312", name: "Prive", debit: 3000000, credit: 0 }, { code: "111", name: "Kas", debit: 0, credit: 3000000 }],
        },
        {
            refNo: "AJ-01", date: "2026-01-31", type: "PENYESUAIAN", desc: "Pemakaian bahan laundry",
            lines: [{ code: "515", name: "Beban Bahan Laundry", debit: 1500000, credit: 0 }, { code: "114", name: "Persediaan Bahan", debit: 0, credit: 1500000 }],
        },
        {
            refNo: "AJ-02", date: "2026-01-31", type: "PENYESUAIAN", desc: "Penyusutan peralatan Januari",
            lines: [{ code: "516", name: "Beban Penyusutan", debit: 500000, credit: 0 }, { code: "122", name: "Akumulasi Penyusutan Peralatan", debit: 0, credit: 500000 }],
        },
    ];

    for (const e of journalEntries) {
        const entryDate = new Date(e.date);
        const existing = await prisma.journalEntry.findFirst({
            where: { branchId: branch.id, referenceNo: e.refNo, date: entryDate },
        });
        if (!existing) {
            await prisma.journalEntry.create({
                data: {
                    branchId: branch.id, date: entryDate, referenceNo: e.refNo,
                    entryType: e.type, description: e.desc,
                    lines: {
                        create: e.lines.map((l) => ({
                            accountCode: l.code, accountName: l.name, ref: l.code,
                            debit: l.debit, credit: l.credit,
                        })),
                    },
                },
            });
        }
    }
    console.log(`✓ ${journalEntries.length} jurnal entry dibuat`);

    console.log("\n✅ Seeding selesai!");
    console.log("📧 Login: owner@laundry.com");
    console.log("🔑 Password: password123");
    console.log(`🔌 API Key cabang: ${branch.apiKey}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

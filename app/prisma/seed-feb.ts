import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Bulatkan ke ratusan terdekat
function round100(num: number) {
    return Math.round(num / 100) * 100;
}

async function main() {
    console.log("🌱 Seeding data for February 2026...");

    const branch = await prisma.branch.findUnique({
        where: { id: "branch-utama-demo" },
    });

    if (!branch) {
        console.error("Cabang utama demo tidak ditemukan!");
        process.exit(1);
    }

    const endDate = new Date("2026-02-23");
    const currentDate = new Date("2026-02-01");

    let jvCounter = 11; // Melanjutkan dari JV-10 di seed.ts

    const generatedEntries = [];

    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split("T")[0];

        // 1. Daily Revenue (Pendapatan Jasa Laundry)
        // 80% Cash, 20% Piutang
        const isCash = Math.random() < 0.8;
        const revenueAmount = round100(randomInt(300000, 1500000));

        const revRefNo = `JV-FEB-${jvCounter++}`;
        generatedEntries.push({
            refNo: revRefNo,
            date: new Date(currentDate),
            type: "UMUM",
            desc: `Pendapatan jasa ${isCash ? 'tunai' : 'kredit'} tanggal ${dateStr}`,
            lines: [
                {
                    code: isCash ? "111" : "113",
                    name: isCash ? "Kas" : "Piutang Usaha",
                    debit: revenueAmount,
                    credit: 0
                },
                {
                    code: "411",
                    name: "Pendapatan Jasa Laundry",
                    debit: 0,
                    credit: revenueAmount
                }
            ]
        });

        // 2. Jika ada piutang, bayar 2-3 hari kemudian
        if (!isCash) {
            const paymentDate = new Date(currentDate);
            paymentDate.setDate(paymentDate.getDate() + randomInt(2, 4));
            // Hanya buat pelunasan jika belum melewati 23 Feb
            if (paymentDate <= endDate) {
                const payRefNo = `JV-FEB-${jvCounter++}`;
                generatedEntries.push({
                    refNo: payRefNo,
                    date: paymentDate,
                    type: "UMUM",
                    desc: `Terima pelunasan piutang tanggal ${dateStr}`,
                    lines: [
                        { code: "111", name: "Kas", debit: revenueAmount, credit: 0 },
                        { code: "113", name: "Piutang Usaha", debit: 0, credit: revenueAmount }
                    ]
                });
            }
        }

        // 3. Beli Persediaan setiap 5 hari
        if (currentDate.getDate() % 5 === 0) {
            const supplyAmount = round100(randomInt(150000, 400000));
            const supRefNo = `JV-FEB-${jvCounter++}`;
            generatedEntries.push({
                refNo: supRefNo,
                date: new Date(currentDate),
                type: "UMUM",
                desc: `Beli persediaan bahan tunai`,
                lines: [
                    { code: "114", name: "Persediaan Bahan", debit: supplyAmount, credit: 0 },
                    { code: "111", name: "Kas", debit: 0, credit: supplyAmount }
                ]
            });
        }

        // 4. Beban Listrik & Air di tanggal 15
        if (currentDate.getDate() === 15) {
            const utilityRefNo = `JV-FEB-${jvCounter++}`;
            generatedEntries.push({
                refNo: utilityRefNo,
                date: new Date(currentDate),
                type: "UMUM",
                desc: `Bayar listrik & air bulan lalu`,
                lines: [
                    { code: "512", name: "Beban Listrik & Air", debit: 2100000, credit: 0 },
                    { code: "111", name: "Kas", debit: 0, credit: 2100000 }
                ]
            });
        }

        // 5. Beban gaji di tanggal 20
        if (currentDate.getDate() === 20) {
            const gajiRefNo = `JV-FEB-${jvCounter++}`;
            generatedEntries.push({
                refNo: gajiRefNo,
                date: new Date(currentDate),
                type: "UMUM",
                desc: `Bayar gaji Februari tunai`,
                lines: [
                    { code: "511", name: "Beban Gaji", debit: 4000000, credit: 0 },
                    { code: "111", name: "Kas", debit: 0, credit: 4000000 }
                ]
            });
        }

        // Lanjut ke hari berikutnya
        currentDate.setDate(currentDate.getDate() + 1);
    }

    // Urutkan berdasarkan tanggal
    generatedEntries.sort((a, b) => a.date.getTime() - b.date.getTime());

    let inserted = 0;
    for (const e of generatedEntries) {
        const existing = await prisma.journalEntry.findFirst({
            where: { branchId: branch.id, referenceNo: e.refNo, date: e.date },
        });
        if (!existing) {
            await prisma.journalEntry.create({
                data: {
                    branchId: branch.id,
                    date: e.date,
                    referenceNo: e.refNo,
                    entryType: e.type,
                    description: e.desc,
                    lines: {
                        create: e.lines.map((l) => ({
                            accountCode: l.code,
                            accountName: l.name,
                            ref: l.code,
                            debit: l.debit,
                            credit: l.credit,
                        })),
                    },
                },
            });
            inserted++;
        }
    }

    console.log(`✓ ${inserted} jurnal entry Februari dibuat (${generatedEntries.length} total)`);
    console.log("\n✅ Seeding Februari selesai!");
}

main().catch(console.error).finally(() => prisma.$disconnect());

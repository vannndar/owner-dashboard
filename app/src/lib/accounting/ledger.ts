// Kalkulasi Buku Besar (General Ledger) dari raw JournalLines
// Format: running balance per akun

export interface LedgerLine {
    date: string;
    referenceNo: string;
    description: string;
    debit: number;
    credit: number;
    balance: number;
}

export interface LedgerAccount {
    code: string;
    name: string;
    type: string;
    normalBalance: string;
    lines: LedgerLine[];
    finalBalance: number;
}

export interface RawJournalLine {
    entryId: string;
    accountCode: string;
    accountName: string;
    ref: string | null;
    debit: number;
    credit: number;
    entry: {
        date: Date;
        referenceNo: string;
        description: string | null;
    };
}

/**
 * Hitung buku besar dari semua journal lines
 * Urutkan per akun, sort by date, hitung running balance
 */
export function calculateLedger(
    lines: RawJournalLine[],
    accountType: string, // saldo normal: DEBIT atau KREDIT
): LedgerLine[] {
    // Sort by date
    const sorted = [...lines].sort(
        (a, b) =>
            new Date(a.entry.date).getTime() - new Date(b.entry.date).getTime()
    );

    let balance = 0;
    return sorted.map((line) => {
        // Saldo normal DEBIT: balance += debit - credit
        // Saldo normal KREDIT: balance += credit - debit
        if (accountType === "DEBIT") {
            balance += line.debit - line.credit;
        } else {
            balance += line.credit - line.debit;
        }

        return {
            date: new Date(line.entry.date).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "2-digit",
                year: "2-digit",
            }),
            referenceNo: line.entry.referenceNo,
            description: line.entry.description ?? "",
            debit: line.debit,
            credit: line.credit,
            balance,
        };
    });
}

/**
 * Format angka ke format Rupiah
 */
export function formatIDR(value: number): string {
    if (value === 0) return "";
    return new Intl.NumberFormat("id-ID").format(Math.abs(value));
}

export function formatIDRFull(value: number): string {
    return new Intl.NumberFormat("id-ID").format(value);
}

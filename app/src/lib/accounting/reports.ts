// Kalkulasi Trial Balance, Laporan Laba Rugi, dan Neraca
// dari raw JournalLines

export interface TrialBalanceLine {
    code: string;
    name: string;
    type: string;
    debit: number;
    credit: number;
}

export interface IncomeStatementData {
    revenues: { code: string; name: string; amount: number }[];
    expenses: { code: string; name: string; amount: number }[];
    totalRevenue: number;
    totalExpense: number;
    netIncome: number;
}

export interface BalanceSheetData {
    assets: { code: string; name: string; amount: number; isContra?: boolean }[];
    liabilities: { code: string; name: string; amount: number }[];
    equity: {
        modal: number;
        netIncome: number;
        prive: number;
        totalEquity: number;
    };
    totalAssets: number;
    totalLiabilities: number;
}

interface AccountBalance {
    code: string;
    name: string;
    type: string;
    normalBalance: string;
    debit: number;
    credit: number;
    netBalance: number; // positif = saldo normal, negatif = lawan
}

/**
 * Aggregate journal lines menjadi saldo per akun
 */
export function aggregateAccountBalances(
    lines: {
        accountCode: string;
        accountName: string;
        debit: number;
        credit: number;
        entry: { entryType: string };
    }[],
    accounts: { code: string; name: string; type: string; normalBalance: string }[],
    filterTypes?: string[] // filter entryType: ["UMUM", "PENYESUAIAN", "PENUTUP"]
): AccountBalance[] {
    const filtered = filterTypes
        ? lines.filter((l) => filterTypes.includes(l.entry.entryType))
        : lines;

    // Group by accountCode
    const map = new Map<string, { debit: number; credit: number }>();
    for (const line of filtered) {
        const existing = map.get(line.accountCode) ?? { debit: 0, credit: 0 };
        map.set(line.accountCode, {
            debit: existing.debit + line.debit,
            credit: existing.credit + line.credit,
        });
    }

    return accounts.map((acc) => {
        const totals = map.get(acc.code) ?? { debit: 0, credit: 0 };
        const netBalance =
            acc.normalBalance === "DEBIT"
                ? totals.debit - totals.credit
                : totals.credit - totals.debit;
        return {
            code: acc.code,
            name: acc.name,
            type: acc.type,
            normalBalance: acc.normalBalance,
            debit: totals.debit,
            credit: totals.credit,
            netBalance,
        };
    });
}

/**
 * Neraca Saldo — Setelah Penyesuaian (UMUM + PENYESUAIAN)
 */
export function calculateTrialBalance(
    balances: AccountBalance[]
): TrialBalanceLine[] {
    return balances
        .filter((b) => b.debit > 0 || b.credit > 0)
        .map((b) => ({
            code: b.code,
            name: b.name,
            type: b.type,
            debit: b.normalBalance === "DEBIT" ? b.netBalance : 0,
            credit: b.normalBalance === "KREDIT" ? b.netBalance : 0,
        }))
        .sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Laporan Laba Rugi
 */
export function calculateIncomeStatement(
    balances: AccountBalance[]
): IncomeStatementData {
    const revenues = balances
        .filter((b) => b.type === "PENDAPATAN" && b.netBalance > 0)
        .map((b) => ({ code: b.code, name: b.name, amount: b.netBalance }));

    const expenses = balances
        .filter((b) => b.type === "BEBAN" && b.netBalance > 0)
        .map((b) => ({ code: b.code, name: b.name, amount: b.netBalance }));

    const totalRevenue = revenues.reduce((s, r) => s + r.amount, 0);
    const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);

    return {
        revenues,
        expenses,
        totalRevenue,
        totalExpense,
        netIncome: totalRevenue - totalExpense,
    };
}

/**
 * Laporan Posisi Keuangan (Neraca)
 */
export function calculateBalanceSheet(
    balances: AccountBalance[],
    netIncome: number
): BalanceSheetData {
    const assets = balances
        .filter((b) => b.type === "ASET" || b.type === "KONTRA_ASET")
        .map((b) => ({
            code: b.code,
            name: b.name,
            amount: b.netBalance,
            isContra: b.type === "KONTRA_ASET",
        }));

    const liabilities = balances
        .filter((b) => b.type === "LIABILITAS" && b.netBalance > 0)
        .map((b) => ({ code: b.code, name: b.name, amount: b.netBalance }));

    const modalAcc = balances.find((b) => b.type === "EKUITAS" && b.code === "311");
    const priveAcc = balances.find((b) => b.code === "312");
    const modal = modalAcc?.netBalance ?? 0;
    const prive = priveAcc?.netBalance ?? 0;
    const totalEquity = modal + netIncome - prive;

    const totalAssets = assets.reduce((s, a) => s + (a.isContra ? -a.amount : a.amount), 0);
    const totalLiabilities = liabilities.reduce((s, l) => s + l.amount, 0);

    return {
        assets,
        liabilities,
        equity: { modal, netIncome, prive, totalEquity },
        totalAssets,
        totalLiabilities,
    };
}

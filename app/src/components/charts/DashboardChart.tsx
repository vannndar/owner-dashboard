"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface Props {
    revenue: number;
    expense: number;
    netIncome: number;
}

// Format angka singkat (juta, ribu)
function formatShort(val: number): string {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(0)}rb`;
    return String(val);
}

export function DashboardChart({ revenue, expense, netIncome }: Props) {
    const data = [
        { name: "Bulan Ini", Pendapatan: revenue, Beban: expense, "Laba Bersih": Math.max(0, netIncome) },
    ];

    if (revenue === 0 && expense === 0) {
        return (
            <div className="h-52 flex items-center justify-center text-slate-600 dark:text-slate-500 text-sm">
                Belum ada data transaksi bulan ini
            </div>
        );
    }

    return (
        <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={formatShort} />
                    <Tooltip
                        contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #1e293b", borderRadius: "8px", color: "#fff" }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        formatter={(val: any) => [`Rp ${new Intl.NumberFormat("id-ID").format(Number(val))}`, ""]}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }} />
                    <Bar dataKey="Pendapatan" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Beban" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Laba Bersih" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface Props {
  revenue: number;
  expense: number;
  netIncome: number;
  theme?: "light" | "dark";
  variant?: "overview" | "detail";
}

function formatShort(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}rb`;
  return String(val);
}

export function DashboardChart({
  revenue,
  expense,
  netIncome,
  theme = "light",
  variant = "overview",
}: Props) {
  const data = [
    {
      name: variant === "detail" ? "Periode Aktif" : "Bulan Ini",
      Pendapatan: revenue,
      Beban: expense,
      "Laba Bersih": Math.max(0, netIncome),
    },
  ];

  if (revenue === 0 && expense === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-[var(--text-muted)]">
        Belum ada data transaksi pada periode ini
      </div>
    );
  }

  const gridColor = theme === "dark" ? "rgba(214, 219, 235, .12)" : "rgba(35, 47, 62, .08)";
  const tickColor = theme === "dark" ? "rgba(229, 234, 246, .75)" : "rgba(28, 39, 53, .75)";

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 12, left: 0, bottom: 6 }}>
          <CartesianGrid vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="name"
            tick={{ fill: tickColor, fontSize: 12, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: tickColor, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={formatShort}
          />
          <Tooltip
            cursor={{ fill: "rgba(86, 112, 151, .08)" }}
            contentStyle={{
              backgroundColor: "var(--bg-elev-1)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              color: "var(--text-strong)",
            }}
            formatter={(val: number | undefined) => [
              `Rp ${new Intl.NumberFormat("id-ID").format(val ?? 0)}`,
              "",
            ]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", color: "var(--text-muted)" }} />
          <Bar dataKey="Pendapatan" fill="var(--success)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Beban" fill="var(--danger)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Laba Bersih" fill="var(--info)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { TrendPoint } from "@/lib/dashboard/metrics";

interface Props {
  data: TrendPoint[];
  theme?: "light" | "dark";
}

function formatShort(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}rb`;
  return String(val);
}

export function DashboardChart({
  data,
  theme = "light",
}: Props) {
  if (data.length === 0 || data.every((item) => item.revenue === 0 && item.expense === 0)) {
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
        <LineChart data={data} margin={{ top: 6, right: 12, left: 0, bottom: 6 }}>
          <CartesianGrid vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="period"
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
          <Line
            type="monotone"
            dataKey="revenue"
            name="Pendapatan"
            stroke="var(--success)"
            strokeWidth={2}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="expense"
            name="Beban"
            stroke="var(--danger)"
            strokeWidth={2}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="netIncome"
            name="Laba Bersih"
            stroke="var(--info)"
            strokeWidth={2}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

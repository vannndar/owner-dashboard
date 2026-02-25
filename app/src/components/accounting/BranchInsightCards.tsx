"use client";

import { TrendingUp, TrendingDown, DollarSign, FileText } from "lucide-react";
import { formatIDRFull } from "@/lib/accounting/ledger";

interface Props {
  totalRevenue: number;
  totalExpense: number;
  netIncome: number;
  totalEntries: number;
  totalAssets: number;
  layout?: "grid" | "row";
  emphasis?: "value" | "trend";
}

export function BranchInsightCards({
  totalRevenue,
  totalExpense,
  netIncome,
  totalEntries,
  totalAssets,
  layout = "grid",
  emphasis = "value",
}: Props) {
  const cards = [
    {
      label: "Pendapatan",
      value: totalRevenue,
      prefix: "Rp",
      icon: TrendingUp,
      tone: "var(--success)",
      hint: `${totalEntries} entri`,
    },
    {
      label: "Beban",
      value: totalExpense,
      prefix: "Rp",
      icon: TrendingDown,
      tone: "var(--danger)",
      hint: "Biaya berjalan",
    },
    {
      label: netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih",
      value: Math.abs(netIncome),
      prefix: netIncome >= 0 ? "+Rp" : "-Rp",
      icon: DollarSign,
      tone: netIncome >= 0 ? "var(--success)" : "var(--danger)",
      hint: emphasis === "trend" ? "Periode aktif" : "Kinerja cabang",
    },
    {
      label: "Total Aset",
      value: totalAssets,
      prefix: "Rp",
      icon: FileText,
      tone: "var(--info)",
      hint: "Nilai tercatat",
    },
  ];

  return (
    <div className={layout === "row" ? "flex flex-wrap gap-2" : "grid grid-cols-2 gap-2 lg:grid-cols-4"}>
      {cards.map((card) => (
        <article
          key={card.label}
          className="surface-1 flex items-center gap-3 border border-[var(--border)] px-3 py-2.5"
        >
          <div className="rounded-lg p-1.5" style={{ background: "color-mix(in oklab, var(--bg-elev-2), white 40%)" }}>
            <card.icon className="h-3.5 w-3.5" style={{ color: card.tone }} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[10px] uppercase tracking-[0.14em] text-[var(--text-soft)]">{card.label}</p>
            <p className="truncate font-mono text-sm font-semibold tabular-nums" style={{ color: card.tone }}>
              {card.prefix} {formatIDRFull(card.value)}
            </p>
            <p className="truncate text-[10px] text-[var(--text-muted)]">{card.hint}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

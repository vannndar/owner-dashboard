"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { IncomeStatementData } from "@/lib/accounting/reports";
import { ToneText } from "@/components/ui/ToneText";

interface Props {
  data: IncomeStatementData;
  branchName: string;
}

function Row({
  label,
  amount,
  bold,
  indent,
  separator,
}: {
  label: string;
  amount?: number;
  bold?: boolean;
  indent?: boolean;
  separator?: boolean;
}) {
  return (
    <>
      {separator ? (
        <tr>
          <td colSpan={2} className="px-4 py-1">
            <div className="border-t border-[var(--border)]" />
          </td>
        </tr>
      ) : null}
      <tr className={`${bold ? "bg-[var(--bg-elev-2)] font-bold" : "hover:bg-[var(--interactive-hover)]"} transition-colors`}>
        <td className={`px-4 py-2 text-sm ${bold ? "text-[var(--text-strong)]" : "text-[var(--text-muted)]"} ${indent ? "pl-8" : ""}`}>
          {label}
        </td>
        <td className={`px-4 py-2 text-right font-mono text-sm tabular-nums whitespace-nowrap ${bold ? amount !== undefined && amount < 0 ? "tone-negative" : "text-[var(--text-strong)]" : "text-[var(--text-muted)]"}`}>
          {amount !== undefined ? `Rp ${formatIDRFull(Math.abs(amount))}${amount < 0 ? " (Rugi)" : ""}` : ""}
        </td>
      </tr>
    </>
  );
}

export function IncomeStatementView({ data, branchName }: Props) {
  const now = new Date();
  const periodLabel = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });

  return (
    <Card className="surface-1 border-[var(--border)]">
      <CardContent className="p-0">
        <div className="border-b border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-6 text-center">
          <h2 className="text-base font-bold text-[var(--text-strong)]">{branchName}</h2>
          <ToneText as="p" className="mt-0.5 text-sm font-medium">
            Laporan Laba Rugi
          </ToneText>
          <ToneText as="p" className="mt-0.5 text-xs">
            Untuk Periode yang Berakhir {periodLabel}
          </ToneText>
        </div>

        {data.revenues.length === 0 && data.expenses.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            Belum ada data pendapatan atau beban
          </ToneText>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px]">
              <tbody>
                <tr className="border-b border-[var(--border)]">
                  <td colSpan={2} className="bg-[var(--bg-elev-2)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Pendapatan
                  </td>
                </tr>
                {data.revenues.map((r) => (
                  <Row key={r.code} label={r.name} amount={r.amount} indent />
                ))}
                <Row label="Total Pendapatan" amount={data.totalRevenue} bold separator />

                <tr className="border-b border-[var(--border)]">
                  <td colSpan={2} className="bg-[var(--bg-elev-2)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Beban
                  </td>
                </tr>
                {data.expenses.map((e) => (
                  <Row key={e.code} label={e.name} amount={e.amount} indent />
                ))}
                <Row label="Total Beban" amount={data.totalExpense} bold separator />

                <tr className="border-t-2 border-[var(--border)] bg-[var(--bg-elev-2)]">
                  <td className="px-4 py-3 text-sm font-bold text-[var(--text-strong)]">{data.netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih"}</td>
                  <td className={`px-4 py-3 text-right font-mono text-base font-bold tabular-nums whitespace-nowrap ${data.netIncome >= 0 ? "tone-positive" : "tone-negative"}`}>
                    Rp {formatIDRFull(Math.abs(data.netIncome))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

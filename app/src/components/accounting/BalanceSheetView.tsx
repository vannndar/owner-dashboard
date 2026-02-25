"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatIDRFull } from "@/lib/accounting/ledger";
import type { BalanceSheetData } from "@/lib/accounting/reports";
import { ToneText } from "@/components/ui/ToneText";

interface Props {
  data: BalanceSheetData;
  branchName: string;
}

function SectionHeader({ label }: { label: string }) {
  return (
    <tr className="border-b border-[var(--border)]">
      <td colSpan={2} className="bg-[var(--bg-elev-2)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </td>
    </tr>
  );
}

function DataRow({
  label,
  amount,
  indent,
  isContra,
  bold,
}: {
  label: string;
  amount: number;
  indent?: boolean;
  isContra?: boolean;
  bold?: boolean;
}) {
  return (
    <tr className={`${bold ? "border-t border-[var(--border)] bg-[var(--bg-elev-2)] font-bold" : "hover:bg-[var(--interactive-hover)]"} transition-colors`}>
      <td className={`px-4 py-2 text-sm ${bold ? "text-[var(--text-strong)]" : "text-[var(--text-muted)]"} ${indent ? "pl-8" : ""}`}>
        {isContra ? `(Dikurangi) ${label}` : label}
      </td>
      <td className={`px-4 py-2 text-right font-mono text-sm tabular-nums whitespace-nowrap ${bold ? "text-[var(--text-strong)]" : isContra ? "tone-negative" : "text-[var(--text-muted)]"}`}>
        {isContra ? `(Rp ${formatIDRFull(amount)})` : `Rp ${formatIDRFull(Math.abs(amount))}`}
      </td>
    </tr>
  );
}

export function BalanceSheetView({ data, branchName }: Props) {
  const now = new Date();
  const dateLabel = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  const isBalanced = Math.abs(data.totalAssets - (data.totalLiabilities + data.equity.totalEquity)) < 1;

  return (
    <Card className="surface-1 border-[var(--border)]">
      <CardContent className="p-0">
        <div className="border-b border-[var(--border)] bg-[var(--bg-elev-1)] px-4 py-6 text-center">
          <h2 className="text-base font-bold text-[var(--text-strong)]">{branchName}</h2>
          <ToneText as="p" className="mt-0.5 text-sm font-medium">
            Laporan Posisi Keuangan (Neraca)
          </ToneText>
          <ToneText as="p" className="mt-0.5 text-xs">
            Per {dateLabel}
          </ToneText>
        </div>

        <div className="grid gap-0 lg:grid-cols-2 lg:divide-x lg:divide-[var(--border)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[280px]">
              <tbody>
                <SectionHeader label="ASET" />
                {data.assets.filter((a) => !a.isContra).map((a) => <DataRow key={a.code} label={a.name} amount={a.amount} indent />)}
                {data.assets.filter((a) => a.isContra).map((a) => <DataRow key={a.code} label={a.name} amount={a.amount} indent isContra />)}
                <DataRow label="Total Aset" amount={data.totalAssets} bold />
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto border-t border-[var(--border)] lg:border-t-0">
            <table className="w-full min-w-[280px]">
              <tbody>
                <SectionHeader label="LIABILITAS" />
                {data.liabilities.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-8 py-2 text-sm italic text-[var(--text-muted)]">
                      (Tidak ada)
                    </td>
                  </tr>
                ) : (
                  data.liabilities.map((l) => <DataRow key={l.code} label={l.name} amount={l.amount} indent />)
                )}
                <DataRow label="Total Liabilitas" amount={data.totalLiabilities} bold />

                <SectionHeader label="EKUITAS" />
                <DataRow label="Modal" amount={data.equity.modal} indent />
                <tr className="transition-colors hover:bg-[var(--interactive-hover)]">
                  <td className="px-8 py-2 text-sm text-[var(--text-muted)]">
                    {data.equity.netIncome >= 0 ? "Ditambah: Laba Bersih" : "Dikurangi: Rugi Bersih"}
                  </td>
                  <td className={`px-4 py-2 text-right font-mono text-sm tabular-nums whitespace-nowrap ${data.equity.netIncome >= 0 ? "tone-positive" : "tone-negative"}`}>
                    {data.equity.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(data.equity.netIncome))}
                  </td>
                </tr>
                {data.equity.prive > 0 ? (
                  <tr className="transition-colors hover:bg-[var(--interactive-hover)]">
                    <td className="px-8 py-2 text-sm text-[var(--text-muted)]">Dikurangi: Prive</td>
                    <td className="px-4 py-2 text-right font-mono text-sm tabular-nums whitespace-nowrap tone-negative">
                      (Rp {formatIDRFull(data.equity.prive)})
                    </td>
                  </tr>
                ) : null}
                <DataRow label="Total Ekuitas" amount={data.equity.totalEquity} bold />

                <tr className="border-t-2 border-[var(--border)] bg-[var(--bg-elev-2)] font-bold">
                  <td className="px-4 py-3 text-sm text-[var(--text-strong)]">Total Liabilitas dan Ekuitas</td>
                  <td className={`px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${isBalanced ? "tone-positive" : "tone-negative"}`}>
                    Rp {formatIDRFull(data.totalLiabilities + data.equity.totalEquity)}
                  </td>
                </tr>
                {isBalanced ? (
                  <tr>
                    <td colSpan={2} className="px-4 pb-3 text-center text-xs tone-positive">
                      Seimbang - Total Aset = Total Liabilitas + Ekuitas
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

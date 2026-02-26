import { CircleDollarSign, TrendingDown, TrendingUp, ReceiptText } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { DataPanel } from "@/components/ui/DataPanel";
import { PeriodSwitcher } from "@/components/dashboard/PeriodSwitcher";
import { DashboardChart } from "@/components/charts/DashboardChart";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { parsePeriod, loadBranchAccountingBundle, loadBranchMetricsSummary } from "@/lib/accounting/branch-workspace";
import { buildTransactionsFromJournal } from "@/lib/accounting/transactions";
import { StatusBadge } from "@/components/ui/StatusBadge";

function deltaHint(deltaPct: number | null): string {
  if (deltaPct === null) return "Belum ada data pembanding";
  const sign = deltaPct >= 0 ? "+" : "";
  return `${sign}${deltaPct.toFixed(1)}% vs periode sebelumnya`;
}

export default async function BranchDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; branchId: string }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const { branchId } = await params;
  const query = await searchParams;
  const period = parsePeriod(query.period);

  const [bundle, metrics] = await Promise.all([
    loadBranchAccountingBundle(branchId),
    loadBranchMetricsSummary(branchId, period),
  ]);

  const transactions = buildTransactionsFromJournal(bundle.journalEntries, bundle.accounts);
  const recentTransactions = transactions.slice(0, 6);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <section className="surface-1 flex flex-col gap-3 border border-[var(--border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-strong)]">Dashboard Cabang</h2>
          <p className="text-xs text-[var(--text-muted)]">Ringkasan operasional dan performa akuntansi</p>
        </div>
        <PeriodSwitcher value={period} />
      </section>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatCard
          label="Total Pendapatan"
          value={`Rp ${formatIDRFull(metrics.totalRevenue)}`}
          icon={CircleDollarSign}
          tone="success"
          hint={deltaHint(metrics.revenueDelta.deltaPct)}
        />
        <StatCard
          label="Total Beban"
          value={`Rp ${formatIDRFull(metrics.totalExpense)}`}
          icon={TrendingDown}
          tone="danger"
          hint={deltaHint(metrics.expenseDelta.deltaPct)}
        />
        <StatCard
          label={metrics.totalNetIncome >= 0 ? "Laba Bersih" : "Rugi Bersih"}
          value={`Rp ${formatIDRFull(Math.abs(metrics.totalNetIncome))}`}
          icon={metrics.totalNetIncome >= 0 ? TrendingUp : TrendingDown}
          tone={metrics.totalNetIncome >= 0 ? "brand" : "warning"}
          hint={deltaHint(metrics.netIncomeDelta.deltaPct)}
        />
        <StatCard
          label="Entri Jurnal"
          value={String(metrics.totalEntries)}
          icon={ReceiptText}
          tone="info"
          hint="UMUM + PENYESUAIAN"
        />
      </div>

      <div className="min-h-0 flex-1 grid gap-3 lg:grid-cols-5">
        <DataPanel
          className="lg:col-span-3"
          title="Tren Pendapatan vs Beban"
          subtitle="Agregasi bulanan berdasarkan periode aktif"
        >
          <DashboardChart data={metrics.trend} />
        </DataPanel>

        <DataPanel
          className="lg:col-span-2"
          title="Aktivitas Terbaru"
          subtitle="Transaksi operasional dari jurnal umum"
        >
          <div className="space-y-2">
            {recentTransactions.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--text-muted)]">Belum ada aktivitas transaksi.</p>
            ) : (
              recentTransactions.map((tx) => (
                <article
                  key={tx.id}
                  className="surface-2 flex items-center gap-3 border border-[var(--border)] px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-strong)]">{tx.referenceNo}</p>
                    <p className="truncate text-xs text-[var(--text-muted)]">{tx.description}</p>
                    <p className="text-[11px] text-[var(--text-soft)]">{tx.date}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge tone={tx.source === "SYNC" ? "info" : "warning"} size="sm">
                      {tx.source}
                    </StatusBadge>
                    <p
                      className={`mt-1 font-mono text-xs font-semibold ${
                        tx.kind === "INFLOW"
                          ? "tone-positive"
                          : tx.kind === "OUTFLOW"
                            ? "tone-negative"
                            : "text-[var(--text-muted)]"
                      }`}
                    >
                      {tx.kind === "OUTFLOW" ? "-" : tx.kind === "INFLOW" ? "+" : ""}Rp {formatIDRFull(tx.amount)}
                    </p>
                  </div>
                </article>
              ))
            )}
          </div>
        </DataPanel>
      </div>
    </div>
  );
}

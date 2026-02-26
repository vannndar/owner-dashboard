import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { loadBranchAccountingBundle, loadBranchWorkspaceContext } from "@/lib/accounting/branch-workspace";
import { buildTransactionsFromJournal, summarizeTransactions } from "@/lib/accounting/transactions";
import { TransactionsTable } from "@/components/accounting/TransactionsTable";
import { requireAuthenticatedUser } from "@/lib/server/auth";

export default async function BranchTransactionsPage({
  params,
}: {
  params: Promise<{ id: string; branchId: string }>;
}) {
  const { id, branchId } = await params;
  const user = await requireAuthenticatedUser();
  const [bundle, context] = await Promise.all([
    loadBranchAccountingBundle(branchId),
    loadBranchWorkspaceContext({ ownerId: user.id, businessId: id, branchId }),
  ]);
  const transactions = buildTransactionsFromJournal(bundle.journalEntries, bundle.accounts);
  const summary = summarizeTransactions(transactions);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <section className="surface-1 border border-[var(--border)] px-4 py-3">
        <h2 className="text-lg font-semibold text-[var(--text-strong)]">Transaksi</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Proyeksi transaksi dari jurnal umum (entry type UMUM)
        </p>
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <StatCard
          label="Total Inflow"
          value={`Rp ${formatIDRFull(summary.totalInflow)}`}
          icon={ArrowDownToLine}
          tone="success"
          hint="Dari akun pendapatan"
        />
        <StatCard
          label="Total Outflow"
          value={`Rp ${formatIDRFull(summary.totalOutflow)}`}
          icon={ArrowUpFromLine}
          tone="danger"
          hint="Dari akun beban"
        />
        <StatCard
          label="Net Flow"
          value={`${summary.netFlow >= 0 ? "+" : "-"}Rp ${formatIDRFull(Math.abs(summary.netFlow))}`}
          icon={ArrowLeftRight}
          tone={summary.netFlow >= 0 ? "brand" : "warning"}
          hint="Inflow - Outflow"
        />
      </div>

      <div className="min-h-0 flex-1">
        <TransactionsTable transactions={transactions} branchName={context.branchName} />
      </div>
    </div>
  );
}

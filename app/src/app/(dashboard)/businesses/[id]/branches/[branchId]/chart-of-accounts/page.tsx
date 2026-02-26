import { requireAuthenticatedUser } from "@/lib/server/auth";
import { ChartOfAccountsTable } from "@/components/accounting/ChartOfAccountsTable";
import { loadBranchAccountingBundle, loadBranchWorkspaceContext } from "@/lib/accounting/branch-workspace";

export default async function BranchChartOfAccountsPage({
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

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <section className="surface-1 border border-[var(--border)] px-4 py-3">
        <h2 className="text-lg font-semibold text-[var(--text-strong)]">Chart of Accounts</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Daftar akun per cabang untuk klasifikasi posting jurnal dan laporan
        </p>
      </section>

      <div className="min-h-0 flex-1">
        <ChartOfAccountsTable accounts={bundle.accounts} branchName={context.branchName} />
      </div>
    </div>
  );
}

import { requireAuthenticatedUser } from "@/lib/server/auth";
import { loadBranchAccountingBundle, loadBranchWorkspaceContext } from "@/lib/accounting/branch-workspace";
import { LedgerView } from "@/components/accounting/LedgerView";

export default async function BranchLedgerPage({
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
        <h2 className="text-lg font-semibold text-[var(--text-strong)]">Buku Besar</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Kartu akun per cabang dari data jurnal yang sudah diposting
        </p>
      </section>

      <div className="min-h-0 flex-1">
        <LedgerView
          accounts={bundle.accounts}
          ledgerByAccount={bundle.ledgerByAccount}
          branchName={context.branchName}
          density="compact"
        />
      </div>
    </div>
  );
}

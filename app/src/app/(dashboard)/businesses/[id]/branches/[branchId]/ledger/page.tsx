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
    <div className="h-full min-h-0 overflow-hidden">
      <LedgerView
        accounts={bundle.accounts}
        ledgerByAccount={bundle.ledgerByAccount}
        branchName={context.branchName}
        density="compact"
      />
    </div>
  );
}

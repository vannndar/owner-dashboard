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
    <div className="h-full min-h-0 overflow-hidden">
      <TransactionsTable transactions={transactions} branchName={context.branchName} summary={summary} />
    </div>
  );
}

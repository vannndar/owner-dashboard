import { requireAuthenticatedUser } from "@/lib/server/auth";
import { loadBranchAccountingBundle, loadBranchWorkspaceContext } from "@/lib/accounting/branch-workspace";
import { JournalEntriesPanel } from "@/components/accounting/JournalEntriesPanel";
import { ManualJournalEntryDialog } from "@/components/accounting/ManualJournalEntryDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function BranchJournalEntriesPage({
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

  const syncCount = bundle.journalEntries.filter((entry) => entry.source === "SYNC").length;
  const manualCount = bundle.journalEntries.filter((entry) => entry.source === "MANUAL").length;

  return (
    <div className="h-full min-h-0 overflow-hidden">
      <JournalEntriesPanel
        branchName={context.branchName}
        entries={bundle.journalEntries}
        actions={<ManualJournalEntryDialog businessId={id} branchId={branchId} accounts={bundle.accounts} />}
        summaryBadges={
          <>
            <StatusBadge tone="info" size="sm">
              Sync {syncCount}
            </StatusBadge>
            <StatusBadge tone="warning" size="sm">
              Manual {manualCount}
            </StatusBadge>
          </>
        }
      />
    </div>
  );
}

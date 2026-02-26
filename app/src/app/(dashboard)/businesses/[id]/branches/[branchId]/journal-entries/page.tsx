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
    <div className="flex h-full min-h-0 flex-col gap-4">
      <section className="surface-1 flex flex-col gap-3 border border-[var(--border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-strong)]">Jurnal Entries</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Jurnal umum lengkap dengan sumber data sync/manual
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <StatusBadge tone="info" size="sm">
              Sync {syncCount}
            </StatusBadge>
            <StatusBadge tone="warning" size="sm">
              Manual {manualCount}
            </StatusBadge>
          </div>
        </div>
        <ManualJournalEntryDialog businessId={id} branchId={branchId} accounts={bundle.accounts} />
      </section>

      <div className="min-h-0 flex-1">
        <JournalEntriesPanel branchName={context.branchName} entries={bundle.journalEntries} />
      </div>
    </div>
  );
}

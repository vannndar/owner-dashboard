import { requireAuthenticatedUser } from "@/lib/server/auth";
import { loadBranchWorkspaceContext } from "@/lib/accounting/branch-workspace";
import { BranchWorkspaceHeader } from "@/components/accounting/BranchWorkspaceHeader";
import { BranchWorkspaceNav } from "@/components/accounting/BranchWorkspaceNav";

export default async function BranchWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string; branchId: string }>;
}) {
  const { id, branchId } = await params;
  const user = await requireAuthenticatedUser();
  const context = await loadBranchWorkspaceContext({
    ownerId: user.id,
    businessId: id,
    branchId,
  });

  const baseHref = `/businesses/${id}/branches/${branchId}`;

  return (
    <div className="mx-auto flex min-h-full max-w-7xl flex-col gap-3">
      <BranchWorkspaceHeader context={context} />
      <BranchWorkspaceNav baseHref={baseHref} />
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

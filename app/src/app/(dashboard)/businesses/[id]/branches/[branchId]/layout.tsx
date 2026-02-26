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
    <div className="mx-auto flex h-[calc(100vh-6.5rem)] max-w-7xl flex-col gap-3 overflow-hidden lg:h-[calc(100vh-5rem)]">
      <BranchWorkspaceHeader context={context} />
      <BranchWorkspaceNav baseHref={baseHref} />
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

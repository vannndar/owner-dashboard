import { redirect } from "next/navigation";

export default async function BranchRootPage({
  params,
}: {
  params: Promise<{ id: string; branchId: string }>;
}) {
  const { id, branchId } = await params;
  redirect(`/businesses/${id}/branches/${branchId}/dashboard`);
}

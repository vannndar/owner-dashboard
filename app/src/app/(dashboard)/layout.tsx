import { requireAuthenticatedUser } from "@/lib/server/auth";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser();
  return <AppShell user={user}>{children}</AppShell>;
}


import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";

interface AppShellProps {
  children: React.ReactNode;
  user: { name?: string | null; email?: string | null };
}

export function AppShell({ children, user }: AppShellProps) {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-strong)]">
      <Sidebar user={user} />
      <div className="flex min-h-screen flex-col lg:ml-[280px]">
        <MobileNav user={user} />
        <main className="page-enter mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 pb-24 md:px-6 lg:px-8 lg:pb-6">
          {children}
        </main>
      </div>
      <MobileNav bottom user={user} />
    </div>
  );
}

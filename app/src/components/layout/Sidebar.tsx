"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  Settings,
  LogOut,
  LayoutDashboard,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/businesses", label: "Bisnis", icon: Building2 },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

interface SidebarProps {
  user: { name?: string | null; email?: string | null };
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="surface-1 fixed inset-y-3 left-3 z-30 hidden w-[280px] flex-col border border-[var(--sidebar-border)] lg:flex">
      <div className="border-b border-[var(--sidebar-border)] px-5 py-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-white">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-strong)]">Laundry Ledger</p>
            <p className="text-xs text-[var(--text-muted)]">Owner Workspace</p>
          </div>
        </div>
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-soft)]">Navigation</p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors",
                active
                  ? "border-[color:oklch(from_var(--brand)_l_c_h_/0.3)] bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                  : "border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--text-strong)]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="flex-1">{label}</span>
              {active ? <ChevronRight className="h-3 w-3" /> : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--sidebar-border)] px-3 py-3">
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elev-2)] px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-bold text-white">
            {user?.name?.charAt(0).toUpperCase() ?? "O"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[var(--text-strong)]">{user?.name}</p>
            <p className="truncate text-xs text-[var(--text-muted)]">{user?.email}</p>
          </div>
          <ThemeToggle />
        </div>
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[color:oklch(from_var(--danger)_l_c_h_/0.1)] hover:text-[var(--danger)]"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </aside>
  );
}


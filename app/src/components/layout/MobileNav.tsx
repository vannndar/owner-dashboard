"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  Settings,
  LogOut,
  LayoutDashboard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/businesses", label: "Bisnis", icon: Building2 },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

interface MobileNavProps {
  user: { name?: string | null; email?: string | null };
  bottom?: boolean;
}

export function MobileNav({ user, bottom }: MobileNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (bottom) {
    return (
      <nav className="surface-1 fixed inset-x-2 bottom-2 z-30 rounded-2xl border border-[var(--border)] lg:hidden">
        <div className="grid grid-cols-3 gap-1 p-1.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors",
                  active
                    ? "bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--text-strong)]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <header className="surface-1 sticky top-2 z-20 mx-2 mt-2 flex items-center justify-between rounded-2xl border border-[var(--border)] px-3 py-2 lg:hidden">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
          <BarChart3 className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text-strong)]">Laundry Ledger</p>
          <p className="text-[10px] text-[var(--text-muted)]">{user?.name ?? "Owner"}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <button
          onClick={handleSignOut}
          className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[color:oklch(from_var(--danger)_l_c_h_/0.1)] hover:text-[var(--danger)]"
          aria-label="Keluar"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}


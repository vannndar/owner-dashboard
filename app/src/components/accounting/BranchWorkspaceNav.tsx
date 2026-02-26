"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, ArrowLeftRight, BookText, FolderTree, FileBarChart2, NotebookPen } from "lucide-react";

interface BranchWorkspaceNavProps {
  baseHref: string;
}

const navItems = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "transactions", label: "Transaksi", icon: ArrowLeftRight },
  { key: "journal-entries", label: "Jurnal", icon: BookText },
  { key: "ledger", label: "Buku Besar", icon: NotebookPen },
  { key: "chart-of-accounts", label: "Daftar Akun", icon: FolderTree },
  { key: "reports", label: "Laporan", icon: FileBarChart2 },
] as const;

export function BranchWorkspaceNav({ baseHref }: BranchWorkspaceNavProps) {
  const pathname = usePathname();

  return (
    <nav className="surface-1 border border-[var(--border)] p-1.5">
      <div className="flex gap-1 overflow-x-auto">
        {navItems.map(({ key, label, icon: Icon }) => {
          const href = `${baseHref}/${key}`;
          const active = pathname === href;
          return (
            <Link
              key={key}
              href={href}
              className={cn(
                "inline-flex min-w-fit items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                active
                  ? "border-[color:oklch(from_var(--brand)_l_c_h_/0.35)] bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                  : "border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--text-strong)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

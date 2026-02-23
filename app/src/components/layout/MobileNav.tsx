"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BarChart3, Building2, Settings, LogOut, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";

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

    if (bottom) {
        return (
            <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 z-30">
                <div className="flex items-center justify-around px-2 py-2">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={cn(
                                    "flex flex-col items-center gap-1 px-4 py-1.5 rounded-lg transition-all",
                                    active ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500"
                                )}
                            >
                                <Icon className="w-5 h-5" />
                                <span className="text-[10px] font-medium">{label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        );
    }

    // Top bar for mobile
    return (
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
            <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-slate-900 dark:text-white text-sm">Owner Dashboard</span>
            </div>
            <div className="flex items-center gap-2">
                <ThemeToggle />
                <div className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
                    {user?.name?.charAt(0).toUpperCase() ?? "O"}
                </div>
                <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors p-1"
                >
                    <LogOut className="w-4 h-4" />
                </button>
            </div>
        </header>
    );
}

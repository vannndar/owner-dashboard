import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const session = await auth();
    if (!session) redirect("/login");
    const user = session.user as { name?: string | null; email?: string | null };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex">
            {/* Desktop Sidebar */}
            <Sidebar user={user} />

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
                {/* Mobile top nav */}
                <MobileNav user={user} />

                <main className="flex-1 p-4 md:p-6 pb-20 lg:pb-6 overflow-auto">
                    {children}
                </main>
            </div>

            {/* Mobile bottom nav */}
            <MobileNav bottom user={user} />
        </div>
    );
}

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Key, Building2, MapPin, Copy } from "lucide-react";
import { CopyButton } from "@/components/settings/CopyButton";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
            businesses: {
                include: { branches: { orderBy: { createdAt: "asc" } } },
                orderBy: { createdAt: "asc" },
            },
        },
    });

    if (!user) redirect("/login");

    return (
        <div className="space-y-6 max-w-3xl mx-auto">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Pengaturan</h1>
                <p className="text-slate-600 dark:text-slate-500 text-sm mt-0.5">Kelola akun, bisnis, dan API key</p>
            </div>

            {/* Profil */}
            <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base text-slate-900 dark:text-white">Profil Owner</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-xl font-bold text-slate-900 dark:text-white flex-shrink-0">
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{user.name}</p>
                            <p className="text-sm text-slate-600 dark:text-slate-500">{user.email}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                        {[
                            { label: "Total Bisnis", val: user.businesses.length },
                            { label: "Total Cabang", val: user.businesses.reduce((s, b) => s + b.branches.length, 0) },
                            { label: "Auth", val: "Email/Password" },
                        ].map((stat) => (
                            <div key={stat.label} className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 text-center">
                                <p className="text-xs text-slate-600 dark:text-slate-500">{stat.label}</p>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{stat.val}</p>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* API Keys per cabang */}
            <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base text-slate-900 dark:text-white flex items-center gap-2">
                        <Key className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> API Key Management
                    </CardTitle>
                    <p className="text-xs text-slate-600 dark:text-slate-500">
                        Gunakan API Key ini di aplikasi kasir/operasional untuk push data ke dashboard.
                        Header: <code className="text-indigo-600 dark:text-indigo-400 bg-slate-100 dark:bg-slate-800 px-1 rounded">X-API-Key: YOUR_KEY</code>
                    </p>
                </CardHeader>
                <CardContent className="space-y-4">
                    {user.businesses.map((biz) => (
                        <div key={biz.id}>
                            <div className="flex items-center gap-2 mb-2">
                                <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                <p className="text-sm font-medium text-slate-900 dark:text-white">{biz.name}</p>
                                <Badge variant="outline" className="text-[10px] border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500">{biz.type}</Badge>
                            </div>
                            <div className="space-y-2 pl-5">
                                {biz.branches.length === 0 ? (
                                    <p className="text-xs text-slate-600 italic">Belum ada cabang</p>
                                ) : (
                                    biz.branches.map((branch) => (
                                        <div key={branch.id} className="flex items-center gap-3 bg-slate-100 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-700/50 rounded-lg px-3 py-2.5">
                                            <MapPin className="w-3.5 h-3.5 text-slate-600 dark:text-slate-500 flex-shrink-0" />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{branch.name}</p>
                                                <code className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono break-all">{branch.apiKey}</code>
                                            </div>
                                            <CopyButton text={branch.apiKey} />
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* API Docs ringkas */}
            <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base text-slate-900 dark:text-white">Panduan Integrasi API</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4">
                        <p className="text-xs text-slate-600 dark:text-slate-500 font-semibold mb-2 uppercase tracking-wider">Endpoint Sync Jurnal</p>
                        <code className="text-xs text-indigo-600 dark:text-indigo-400 block font-mono">POST /api/v1/sync/journal</code>
                        <code className="text-xs text-slate-600 dark:text-slate-500 block font-mono mt-1">Header: X-API-Key: {"<branch_api_key>"}</code>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4">
                        <p className="text-xs text-slate-600 dark:text-slate-500 font-semibold mb-2 uppercase tracking-wider">Endpoint Sync Chart of Accounts</p>
                        <code className="text-xs text-indigo-600 dark:text-indigo-400 block font-mono">POST /api/v1/sync/accounts</code>
                        <code className="text-xs text-slate-600 dark:text-slate-500 block font-mono mt-1">Header: X-API-Key: {"<branch_api_key>"}</code>
                    </div>
                    <p className="text-xs text-slate-600">
                        Lihat <code className="text-indigo-500">implementation_plan.md</code> untuk format request body lengkap.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}

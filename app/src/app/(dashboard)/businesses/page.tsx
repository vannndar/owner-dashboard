import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, MapPin, Plus, ChevronRight, Power } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BusinessesPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    const businesses = await prisma.business.findMany({
        where: { ownerId: session.user.id },
        include: {
            branches: { where: { isActive: true }, select: { id: true, name: true } },
        },
        orderBy: { createdAt: "asc" },
    });

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bisnis Saya</h1>
                    <p className="text-slate-600 dark:text-slate-500 text-sm mt-0.5">{businesses.length} bisnis terdaftar</p>
                </div>
                <Link href="/businesses/new">
                    <Button className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-lg shadow-indigo-500/20">
                        <Plus className="w-4 h-4" /> Tambah Bisnis
                    </Button>
                </Link>
            </div>

            {businesses.length === 0 ? (
                <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-16">
                        <Building2 className="w-12 h-12 text-slate-700 mb-4" />
                        <p className="text-slate-600 dark:text-slate-500 font-medium mb-1">Belum ada bisnis</p>
                        <p className="text-slate-600 text-sm mb-4">Tambahkan bisnis pertama Anda untuk mulai memantau</p>
                        <Link href="/businesses/new">
                            <Button className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2">
                                <Plus className="w-4 h-4" /> Tambah Bisnis Pertama
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {businesses.map((biz) => (
                        <Link key={biz.id} href={`/businesses/${biz.id}`}>
                            <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:border-slate-700 hover:bg-white dark:bg-slate-900 transition-all duration-150 cursor-pointer group">
                                <CardContent className="p-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-indigo-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                                            <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-500 dark:text-indigo-300 transition-colors truncate">
                                                    {biz.name}
                                                </h3>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-xs flex-shrink-0 ${biz.isActive
                                                            ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                                                            : "border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-500"
                                                        }`}
                                                >
                                                    {biz.isActive ? "Aktif" : "Nonaktif"}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-500">
                                                <span>{biz.type}</span>
                                                <span className="flex items-center gap-1">
                                                    <MapPin className="w-3 h-3" /> {biz.branches.length} Cabang
                                                </span>
                                            </div>
                                            {biz.branches.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-2">
                                                    {biz.branches.slice(0, 3).map((b) => (
                                                        <span key={b.id} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-500 px-2 py-0.5 rounded-full border border-slate-300 dark:border-slate-700">
                                                            {b.name}
                                                        </span>
                                                    ))}
                                                    {biz.branches.length > 3 && (
                                                        <span className="text-[10px] text-slate-600 dark:text-slate-500">+{biz.branches.length - 3} lainnya</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-indigo-600 dark:text-indigo-400 transition-colors flex-shrink-0" />
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

const BUSINESS_TYPES = [
    "Laundry", "Restoran", "Kafe", "Retail/Toko", "Jasa", "Manufaktur", "Properti", "Lainnya"
];

export default function NewBusinessPage() {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [name, setName] = useState("");
    const [type, setType] = useState("Laundry");
    const [customType, setCustomType] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        const finalType = type === "Lainnya" ? customType : type;
        if (!name.trim() || !finalType.trim()) {
            setError("Nama dan jenis bisnis wajib diisi");
            return;
        }

        startTransition(async () => {
            const res = await fetch("/api/businesses", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name.trim(), type: finalType.trim() }),
            });
            if (res.ok) {
                const data = await res.json();
                router.push(`/businesses/${data.id}`);
            } else {
                const err = await res.json();
                setError(err.error ?? "Terjadi kesalahan");
            }
        });
    };

    return (
        <div className="max-w-lg mx-auto space-y-6">
            <div>
                <Link href="/businesses" className="flex items-center gap-2 text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:text-white text-sm mb-4 w-fit transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Bisnis
                </Link>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tambah Bisnis Baru</h1>
                <p className="text-slate-600 dark:text-slate-500 text-sm mt-0.5">Buat bisnis baru dan tambahkan cabang-cabangnya</p>
            </div>

            <Card className="bg-white shadow-sm dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-indigo-500/20 rounded-xl flex items-center justify-center mb-2">
                        <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <CardTitle className="text-slate-900 dark:text-white">Informasi Bisnis</CardTitle>
                    <CardDescription className="text-slate-600 dark:text-slate-500">Detail dasar bisnis Anda</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="text-slate-600 dark:text-slate-300">Nama Bisnis <span className="text-red-600 dark:text-red-400">*</span></Label>
                            <Input
                                id="name"
                                placeholder="Contoh: Laundry Bersih Jaya"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-500 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 dark:focus:ring-indigo-500/40"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-slate-600 dark:text-slate-300">Jenis Bisnis <span className="text-red-600 dark:text-red-400">*</span></Label>
                            <div className="grid grid-cols-2 gap-2">
                                {BUSINESS_TYPES.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setType(t)}
                                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all border ${type === t
                                                ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-500 dark:text-indigo-300"
                                                : "bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:text-white hover:border-slate-300 dark:border-slate-600"
                                            }`}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                            {type === "Lainnya" && (
                                <Input
                                    placeholder="Masukkan jenis bisnis..."
                                    value={customType}
                                    onChange={(e) => setCustomType(e.target.value)}
                                    className="bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-500 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 dark:focus:ring-indigo-500/40 mt-2"
                                />
                            )}
                        </div>

                        {error && (
                            <div className="bg-red-50 dark:bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm px-3 py-2 rounded-lg">
                                {error}
                            </div>
                        )}

                        <Button
                            type="submit"
                            disabled={isPending}
                            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium shadow-lg shadow-indigo-500/20"
                        >
                            {isPending ? (
                                <span className="flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                                </span>
                            ) : (
                                "Buat Bisnis"
                            )}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

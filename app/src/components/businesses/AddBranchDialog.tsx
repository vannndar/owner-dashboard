"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2 } from "lucide-react";

export function AddBranchDialog({ businessId }: { businessId: string }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        if (!name.trim()) { setError("Nama cabang wajib diisi"); return; }

        startTransition(async () => {
            const res = await fetch(`/api/businesses/${businessId}/branches`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name.trim(), address: address.trim() || null }),
            });
            if (res.ok) {
                setOpen(false);
                setName("");
                setAddress("");
                router.refresh();
            } else {
                const err = await res.json();
                setError(err.error ?? "Terjadi kesalahan");
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-lg shadow-indigo-500/20 flex-shrink-0">
                    <Plus className="w-4 h-4" /> Tambah Cabang
                </Button>
            </DialogTrigger>
            <DialogContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white max-w-md">
                <DialogHeader>
                    <DialogTitle>Tambah Cabang Baru</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    <div className="space-y-2">
                        <Label className="text-slate-600 dark:text-slate-300">Nama Cabang <span className="text-red-600 dark:text-red-400">*</span></Label>
                        <Input
                            placeholder="Contoh: Cabang Utara"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-500 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 dark:focus:ring-indigo-500/40"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-slate-600 dark:text-slate-300">Alamat <span className="text-slate-600 dark:text-slate-500">(opsional)</span></Label>
                        <Input
                            placeholder="Jl. Contoh No. 1"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-500 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 dark:focus:ring-indigo-500/40"
                        />
                    </div>
                    {error && <p className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-lg">{error}</p>}
                    <Button type="submit" disabled={isPending} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white">
                        {isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Menyimpan...</> : "Tambah Cabang"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

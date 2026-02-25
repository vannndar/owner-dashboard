"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2 } from "lucide-react";
import { ActionButton } from "@/components/ui/ActionButton";
import { ToneText } from "@/components/ui/ToneText";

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
    if (!name.trim()) {
      setError("Nama cabang wajib diisi");
      return;
    }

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
        <ActionButton className="gap-2">
          <Plus className="h-4 w-4" /> Tambah Cabang
        </ActionButton>
      </DialogTrigger>
      <DialogContent className="max-w-md border-[var(--border)] bg-[var(--bg-elev-1)] text-[var(--text-strong)]">
        <DialogHeader>
          <DialogTitle>Tambah Cabang Baru</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label>
              Nama Cabang <ToneText as="span" tone="negative">*</ToneText>
            </Label>
            <Input
              placeholder="Contoh: Cabang Utara"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-[var(--bg-elev-2)]"
            />
          </div>
          <div className="space-y-2">
            <Label>
              Alamat <ToneText as="span" className="text-xs">(opsional)</ToneText>
            </Label>
            <Input
              placeholder="Jl. Contoh No. 1"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="bg-[var(--bg-elev-2)]"
            />
          </div>
          {error ? (
            <p className="rounded-lg border border-[color:oklch(from_var(--tone-negative)_l_c_h_/0.35)] bg-[color:oklch(from_var(--tone-negative)_l_c_h_/0.1)] px-3 py-2 text-sm text-[var(--tone-negative)]">
              {error}
            </p>
          ) : null}
          <ActionButton type="submit" disabled={isPending} className="w-full">
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Tambah Cabang"
            )}
          </ActionButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}

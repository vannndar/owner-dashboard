"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";

const BUSINESS_TYPES = ["Laundry", "Restoran", "Kafe", "Retail/Toko", "Jasa", "Manufaktur", "Properti", "Lainnya"];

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
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/businesses" className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-strong)]">
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Bisnis
      </Link>

      <PageHeader
        title="Tambah Bisnis Baru"
        subtitle="Buat entitas bisnis utama sebelum menambahkan cabang"
      />

      <section className="surface-1 border border-[var(--border)] p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-strong)]">Informasi Bisnis</p>
            <p className="text-sm text-[var(--text-muted)]">Lengkapi data dasar untuk memulai</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Nama Bisnis</Label>
            <Input
              id="name"
              placeholder="Contoh: Laundry Bersih Jaya"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-[var(--bg-elev-1)]"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Jenis Bisnis</Label>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {BUSINESS_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    type === t
                      ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                      : "border-[var(--border)] bg-[var(--bg-elev-2)] text-[var(--text-muted)] hover:text-[var(--text-strong)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            {type === "Lainnya" ? (
              <Input
                placeholder="Masukkan jenis bisnis..."
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className="bg-[var(--bg-elev-1)]"
              />
            ) : null}
          </div>

          {error ? (
            <div className="rounded-lg border border-[color:oklch(from_var(--danger)_l_c_h_/0.35)] bg-[color:oklch(from_var(--danger)_l_c_h_/0.08)] px-3 py-2 text-sm text-[var(--danger)]">
              {error}
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={isPending}
            className="w-full bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]"
          >
            {isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan...
              </span>
            ) : (
              "Buat Bisnis"
            )}
          </Button>
        </form>
      </section>
    </div>
  );
}

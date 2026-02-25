"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  createBusinessAction,
  initialCreateBusinessState,
} from "@/app/(dashboard)/businesses/actions";

const BUSINESS_TYPES = [
  "Laundry",
  "Restoran",
  "Kafe",
  "Retail/Toko",
  "Jasa",
  "Manufaktur",
  "Properti",
  "Lainnya",
];

export default function NewBusinessPage() {
  const router = useRouter();
  const [type, setType] = useState("Laundry");
  const [customType, setCustomType] = useState("");
  const [state, formAction, pending] = useActionState(createBusinessAction, initialCreateBusinessState);

  const finalType = useMemo(
    () => (type === "Lainnya" ? customType.trim() : type),
    [type, customType]
  );

  useEffect(() => {
    if (state.ok && state.businessId) {
      router.push(`/businesses/${state.businessId}`);
      router.refresh();
    }
  }, [router, state.businessId, state.ok]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/businesses"
        className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-strong)]"
      >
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

        <form action={formAction} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Nama Bisnis</Label>
            <Input
              id="name"
              name="name"
              placeholder="Contoh: Laundry Bersih Jaya"
              className="bg-[var(--bg-elev-1)]"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Jenis Bisnis</Label>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {BUSINESS_TYPES.map((businessType) => (
                <button
                  key={businessType}
                  type="button"
                  onClick={() => setType(businessType)}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    type === businessType
                      ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                      : "border-[var(--border)] bg-[var(--bg-elev-2)] text-[var(--text-muted)] hover:text-[var(--text-strong)]"
                  }`}
                >
                  {businessType}
                </button>
              ))}
            </div>
            {type === "Lainnya" ? (
              <Input
                placeholder="Masukkan jenis bisnis..."
                value={customType}
                onChange={(event) => setCustomType(event.target.value)}
                className="bg-[var(--bg-elev-1)]"
              />
            ) : null}
            <input type="hidden" name="type" value={finalType} />
          </div>

          {state.error ? (
            <div className="rounded-lg border border-[color:oklch(from_var(--danger)_l_c_h_/0.35)] bg-[color:oklch(from_var(--danger)_l_c_h_/0.08)] px-3 py-2 text-sm text-[var(--danger)]">
              {state.error}
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={pending}
            className="w-full bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]"
          >
            {pending ? (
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


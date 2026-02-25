"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2, TriangleAlert } from "lucide-react";
import { ActionButton } from "@/components/ui/ActionButton";
import { ToneText } from "@/components/ui/ToneText";
import { CopyButton } from "@/components/settings/CopyButton";
import {
  createBranchAction,
  initialCreateBranchState,
} from "@/app/(dashboard)/businesses/actions";

function AddBranchDialogContent({
  businessId,
  onDone,
}: {
  businessId: string;
  onDone: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createBranchAction, initialCreateBranchState);

  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [router, state.ok]);

  if (state.issuedApiKey) {
    return (
      <div className="space-y-3 pt-2">
        <div className="rounded-lg border border-[color:oklch(from_var(--warning)_l_c_h_/0.35)] bg-[color:oklch(from_var(--warning)_l_c_h_/0.1)] px-3 py-2 text-xs text-[var(--text-strong)]">
          <p className="mb-1 inline-flex items-center gap-1.5 font-medium">
            <TriangleAlert className="h-3.5 w-3.5 text-[var(--warning)]" />
            Simpan API key ini sekarang.
          </p>
          <p>Key hanya ditampilkan sekali dan tidak bisa dilihat ulang.</p>
        </div>
        <div className="surface-2 flex items-center gap-3 border border-[var(--border)] px-3 py-2.5">
          <code className="min-w-0 flex-1 break-all font-mono text-[11px] text-[var(--brand)]">
            {state.issuedApiKey}
          </code>
          <CopyButton text={state.issuedApiKey} />
        </div>
        <ActionButton type="button" onClick={onDone} className="w-full">
          Selesai
        </ActionButton>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4 pt-2">
      <input type="hidden" name="businessId" value={businessId} />
      <div className="space-y-2">
        <Label>
          Nama Cabang <ToneText as="span" tone="negative">*</ToneText>
        </Label>
        <Input
          name="name"
          placeholder="Contoh: Cabang Utara"
          className="bg-[var(--bg-elev-2)]"
          required
        />
      </div>
      <div className="space-y-2">
        <Label>
          Alamat <ToneText as="span" className="text-xs">(opsional)</ToneText>
        </Label>
        <Input
          name="address"
          placeholder="Jl. Contoh No. 1"
          className="bg-[var(--bg-elev-2)]"
        />
      </div>
      {state.error ? (
        <p className="rounded-lg border border-[color:oklch(from_var(--tone-negative)_l_c_h_/0.35)] bg-[color:oklch(from_var(--tone-negative)_l_c_h_/0.1)] px-3 py-2 text-sm text-[var(--tone-negative)]">
          {state.error}
        </p>
      ) : null}
      <ActionButton type="submit" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          "Tambah Cabang"
        )}
      </ActionButton>
    </form>
  );
}

export function AddBranchDialog({ businessId }: { businessId: string }) {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setVersion((current) => current + 1);
        }
      }}
    >
      <DialogTrigger asChild>
        <ActionButton className="gap-2">
          <Plus className="h-4 w-4" /> Tambah Cabang
        </ActionButton>
      </DialogTrigger>
      <DialogContent className="max-w-md border-[var(--border)] bg-[var(--bg-elev-1)] text-[var(--text-strong)]">
        <DialogHeader>
          <DialogTitle>Tambah Cabang Baru</DialogTitle>
        </DialogHeader>
        <AddBranchDialogContent key={version} businessId={businessId} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}


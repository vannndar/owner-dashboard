"use client";

import { useActionState, useState } from "react";
import { RefreshCw, Loader2, TriangleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ActionButton } from "@/components/ui/ActionButton";
import { CopyButton } from "@/components/settings/CopyButton";
import {
  initialRotateApiKeyState,
  rotateBranchApiKeyAction,
} from "@/app/(dashboard)/settings/actions";

function RotateApiKeyDialogContent({
  branchId,
  onClose,
}: {
  branchId: string;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(rotateBranchApiKeyAction, initialRotateApiKeyState);

  if (state.issuedApiKey) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-[color:oklch(from_var(--warning)_l_c_h_/0.35)] bg-[color:oklch(from_var(--warning)_l_c_h_/0.1)] px-3 py-2 text-xs text-[var(--text-strong)]">
          <p className="mb-1 inline-flex items-center gap-1.5 font-medium">
            <TriangleAlert className="h-3.5 w-3.5 text-[var(--warning)]" />
            API key lama tidak berlaku setelah rotasi.
          </p>
          <p>Simpan key baru ini sekarang karena tidak bisa dilihat ulang.</p>
        </div>
        <div className="surface-2 flex items-center gap-3 border border-[var(--border)] px-3 py-2.5">
          <code className="min-w-0 flex-1 break-all font-mono text-[11px] text-[var(--brand)]">
            {state.issuedApiKey}
          </code>
          <CopyButton text={state.issuedApiKey} />
        </div>
        <ActionButton type="button" onClick={onClose} className="w-full">
          Tutup
        </ActionButton>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="branchId" value={branchId} />
      <p className="text-sm text-[var(--text-muted)]">
        Lanjutkan untuk membuat API key baru untuk cabang ini.
      </p>
      {state.error ? (
        <p className="rounded-lg border border-[color:oklch(from_var(--danger)_l_c_h_/0.35)] bg-[color:oklch(from_var(--danger)_l_c_h_/0.08)] px-3 py-2 text-xs text-[var(--danger)]">
          {state.error}
        </p>
      ) : null}
      <ActionButton type="submit" disabled={pending} tone="warning" className="w-full">
        {pending ? (
          <span className="inline-flex items-center gap-1.5">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memproses...
          </span>
        ) : (
          "Rotasi API Key"
        )}
      </ActionButton>
    </form>
  );
}

export function RotateApiKeyDialog({ branchId }: { branchId: string }) {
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
        <button className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--interactive-default)] px-2 py-1 text-[11px] text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]">
          <RefreshCw className="h-3 w-3" />
          Rotasi
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-[var(--border)] bg-[var(--bg-elev-1)]">
        <DialogHeader>
          <DialogTitle>Rotasi API Key Cabang</DialogTitle>
        </DialogHeader>
        <RotateApiKeyDialogContent key={version} branchId={branchId} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}


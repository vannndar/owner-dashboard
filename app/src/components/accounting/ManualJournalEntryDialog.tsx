"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { BranchAccount } from "@/lib/accounting/branch-workspace";
import {
  createManualJournalEntryAction,
  initialManualJournalActionState,
} from "@/app/(dashboard)/businesses/[id]/branches/[branchId]/journal-entries/actions";

interface DraftLine {
  accountCode: string;
  ref: string;
  debit: string;
  credit: string;
}

interface ManualJournalEntryDialogProps {
  businessId: string;
  branchId: string;
  accounts: BranchAccount[];
}

function todayDateValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const emptyLine: DraftLine = {
  accountCode: "",
  ref: "",
  debit: "",
  credit: "",
};

export function ManualJournalEntryDialog({
  businessId,
  branchId,
  accounts,
}: ManualJournalEntryDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [entryDate, setEntryDate] = useState(todayDateValue());
  const [entryType, setEntryType] = useState<"PENYESUAIAN" | "PENUTUP">("PENYESUAIAN");
  const [referenceNo, setReferenceNo] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([{ ...emptyLine }, { ...emptyLine }]);

  const [state, formAction, isPending] = useActionState(
    createManualJournalEntryAction,
    initialManualJournalActionState
  );

  const accountNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const account of accounts) {
      map.set(account.code, account.name);
    }
    return map;
  }, [accounts]);

  const linesPayload = useMemo(
    () =>
      JSON.stringify(
        lines.map((line) => ({
          accountCode: line.accountCode,
          accountName: accountNameByCode.get(line.accountCode) ?? "",
          ref: line.ref || line.accountCode || null,
          debit: Number(line.debit || "0"),
          credit: Number(line.credit || "0"),
        }))
      ),
    [lines, accountNameByCode]
  );

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        acc.debit += Number(line.debit || "0");
        acc.credit += Number(line.credit || "0");
        return acc;
      },
      { debit: 0, credit: 0 }
    );
  }, [lines]);

  useEffect(() => {
    if (!state.ok) return;
    router.refresh();
  }, [state.ok, router]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setReferenceNo("");
      setDescription("");
      setLines([{ ...emptyLine }, { ...emptyLine }]);
    }
  };

  const updateLine = (index: number, patch: Partial<DraftLine>) => {
    setLines((current) =>
      current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line))
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]">
          <Plus className="h-4 w-4" />
          Jurnal Manual
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Buat Jurnal Manual</DialogTitle>
          <DialogDescription>
            Hanya untuk entri penyesuaian dan penutupan agar integritas sync tetap terjaga.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="businessId" value={businessId} />
          <input type="hidden" name="branchId" value={branchId} />
          <input type="hidden" name="linesJson" value={linesPayload} />

          <div className="grid gap-3 md:grid-cols-3">
            <label className="space-y-1 text-xs text-[var(--text-muted)]">
              Tanggal
              <Input
                type="date"
                name="entryDate"
                value={entryDate}
                onChange={(event) => setEntryDate(event.target.value)}
                className="h-8"
                required
              />
            </label>

            <label className="space-y-1 text-xs text-[var(--text-muted)]">
              Tipe Entri
              <select
                name="entryType"
                value={entryType}
                onChange={(event) => setEntryType(event.target.value as "PENYESUAIAN" | "PENUTUP")}
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-elev-1)] px-2 text-xs text-[var(--text-strong)]"
              >
                <option value="PENYESUAIAN">PENYESUAIAN</option>
                <option value="PENUTUP">PENUTUP</option>
              </select>
            </label>

            <label className="space-y-1 text-xs text-[var(--text-muted)]">
              No Referensi (Opsional)
              <Input
                name="referenceNo"
                value={referenceNo}
                onChange={(event) => setReferenceNo(event.target.value)}
                className="h-8"
                placeholder="Auto jika kosong"
              />
            </label>
          </div>

          <label className="space-y-1 text-xs text-[var(--text-muted)]">
            Deskripsi
            <Input
              name="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="h-8"
              placeholder="Catatan entri (opsional)"
            />
          </label>

          <section className="space-y-2 rounded-lg border border-[var(--border)] p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--text-strong)]">Baris Jurnal</p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setLines((current) => [...current, { ...emptyLine }])}
              >
                <Plus className="h-3 w-3" />
                Tambah Baris
              </Button>
            </div>

            <div className="space-y-2">
              {lines.map((line, index) => (
                <div key={index} className="grid gap-2 rounded-md border border-[var(--border)] p-2 md:grid-cols-[1.4fr,1fr,1fr,1fr,auto]">
                  <select
                    value={line.accountCode}
                    onChange={(event) =>
                      updateLine(index, {
                        accountCode: event.target.value,
                        ref: event.target.value,
                      })
                    }
                    className="h-8 rounded-md border border-[var(--border)] bg-[var(--bg-elev-1)] px-2 text-xs text-[var(--text-strong)]"
                  >
                    <option value="">Pilih akun...</option>
                    {accounts.map((account) => (
                      <option key={account.code} value={account.code}>
                        {account.code} - {account.name}
                      </option>
                    ))}
                  </select>

                  <Input
                    value={line.ref}
                    onChange={(event) => updateLine(index, { ref: event.target.value })}
                    placeholder="Ref"
                    className="h-8 text-xs"
                  />

                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.debit}
                    onChange={(event) => updateLine(index, { debit: event.target.value })}
                    placeholder="Debit"
                    className="h-8 text-xs"
                  />

                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.credit}
                    onChange={(event) => updateLine(index, { credit: event.target.value })}
                    placeholder="Kredit"
                    className="h-8 text-xs"
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() =>
                      setLines((current) => (current.length <= 2 ? current : current.filter((_, i) => i !== index)))
                    }
                    aria-label="Hapus baris"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-md bg-[var(--bg-elev-2)] px-3 py-2 text-xs">
              <p className="text-[var(--text-muted)]">Total Debit/Kredit harus seimbang</p>
              <p
                className={`font-mono font-semibold ${
                  Math.abs(totals.debit - totals.credit) <= 0.01 ? "tone-positive" : "tone-negative"
                }`}
              >
                D {totals.debit.toFixed(2)} | K {totals.credit.toFixed(2)}
              </p>
            </div>
          </section>

          {state.error ? <p className="text-xs tone-negative">{state.error}</p> : null}
          {state.ok ? (
            <p className="text-xs tone-positive">
              Jurnal manual berhasil dibuat. Data terbaru akan tampil setelah dialog ditutup.
            </p>
          ) : null}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Jurnal Manual"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

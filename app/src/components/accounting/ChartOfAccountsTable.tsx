"use client";

import { Fragment, useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToneText } from "@/components/ui/ToneText";
import { ACCOUNT_LABELS, ACCOUNT_TONE_MAP } from "@/lib/ui/account-tones";
import { Input } from "@/components/ui/input";

interface Account {
  code: string;
  name: string;
  type: keyof typeof ACCOUNT_TONE_MAP;
  normalBalance: string;
  isActive?: boolean;
}

const GROUPS: (keyof typeof ACCOUNT_TONE_MAP)[] = [
  "ASET",
  "LIABILITAS",
  "EKUITAS",
  "PENDAPATAN",
  "BEBAN",
  "KONTRA_ASET",
];

export function ChartOfAccountsTable({ accounts, branchName }: { accounts: Account[]; branchName: string }) {
  const [search, setSearch] = useState("");

  const filteredAccounts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return accounts;
    return accounts.filter(
      (account) =>
        account.code.toLowerCase().includes(keyword) ||
        account.name.toLowerCase().includes(keyword) ||
        ACCOUNT_LABELS[account.type].toLowerCase().includes(keyword)
    );
  }, [accounts, search]);

  const grouped = GROUPS.map((type) => ({
    type,
    label: ACCOUNT_LABELS[type],
    tone: ACCOUNT_TONE_MAP[type],
    accounts: filteredAccounts.filter((a) => a.type === type).sort((a, b) => a.code.localeCompare(b.code)),
  })).filter((g) => g.accounts.length > 0);

  return (
    <Card className="surface-1 flex h-full flex-col overflow-hidden border-[var(--border)]">
      <CardHeader className="flex-shrink-0 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-strong)]">Daftar Akun (Chart of Accounts)</h2>
            <ToneText as="p" className="mt-0.5 text-xs">
              {branchName} - {filteredAccounts.length} akun terdaftar
            </ToneText>
          </div>
          <div className="flex max-w-xs flex-wrap justify-end gap-1.5">
            {GROUPS.filter((t) => accounts.some((a) => a.type === t)).map((type) => (
              <StatusBadge key={type} tone={ACCOUNT_TONE_MAP[type]} size="sm">
                {ACCOUNT_LABELS[type]}
              </StatusBadge>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col p-0 pt-0">
        <div className="border-b border-[var(--border)] px-4 py-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kode akun, nama akun, atau kelompok..."
            className="h-8 bg-[var(--interactive-default)] text-xs"
            aria-label="Cari akun"
          />
        </div>
        {filteredAccounts.length === 0 ? (
          <ToneText as="p" className="py-12 text-center text-sm">
            {accounts.length === 0 ? (
              <>
                Belum ada akun terdaftar. Sinkronisasi dari aplikasi kasir menggunakan{" "}
                <code className="text-[var(--brand)]">POST /api/v1/sync/accounts</code>
              </>
            ) : (
              "Belum ada akun yang cocok dengan pencarian ini."
            )}
          </ToneText>
        ) : (
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="min-w-[480px] w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[var(--border)] bg-[var(--bg-elev-1)]">
                  <th className="h-10 w-20 px-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kode</th>
                  <th className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Nama Akun</th>
                  <th className="h-10 w-32 px-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Kelompok</th>
                  <th className="h-10 w-28 px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Saldo Normal</th>
                  <th className="h-10 w-20 px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Status</th>
                </tr>
              </thead>
              <tbody>
                {grouped.map((group) => (
                  <Fragment key={group.type}>
                    <tr className="h-[42px] border-b border-[var(--border)] bg-[var(--bg-elev-2)]">
                      <td colSpan={5} className="px-4 text-xs font-bold uppercase tracking-widest">
                        <ToneText as="span" tone={group.tone}>
                          {group.label} ({group.accounts.length} akun)
                        </ToneText>
                      </td>
                    </tr>
                    {group.accounts.map((acc, i) => (
                      <tr
                        key={acc.code}
                        className={`h-[42px] border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)] ${i % 2 ? "bg-[color:oklch(from_var(--bg-elev-2)_l_c_h_/0.6)]" : ""}`}
                      >
                        <td className="truncate px-4 text-right font-mono text-sm font-semibold text-[var(--text-strong)]">{acc.code}</td>
                        <td className="truncate px-4 text-[var(--text-strong)]">{acc.name}</td>
                        <td className="truncate px-4">
                          <StatusBadge tone={ACCOUNT_TONE_MAP[acc.type]} size="sm">
                            {ACCOUNT_LABELS[acc.type]}
                          </StatusBadge>
                        </td>
                        <td className="truncate px-4 text-center">
                          <StatusBadge tone={acc.normalBalance === "DEBIT" ? "positive" : "info"} size="sm">
                            {acc.normalBalance}
                          </StatusBadge>
                        </td>
                        <td className="truncate px-4 text-center">
                          <ToneText tone={acc.isActive !== false ? "positive" : "muted"} className="text-[11px] font-medium">
                            {acc.isActive !== false ? "Aktif" : "Nonaktif"}
                          </ToneText>
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

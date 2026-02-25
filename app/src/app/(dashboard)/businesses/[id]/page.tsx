import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, ChevronRight } from "lucide-react";
import { aggregateAccountBalances, calculateIncomeStatement } from "@/lib/accounting/reports";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { AddBranchDialog } from "@/components/businesses/AddBranchDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

export default async function BusinessDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAuthenticatedUser();

  const supabase = await createSupabaseServerClient();

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id,name,type,is_active")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (businessError) throw businessError;
  if (!business) notFound();

  const { data: branches, error: branchError } = await supabase
    .from("branches")
    .select("id,name,address,is_active,business_id,created_at")
    .eq("business_id", business.id)
    .order("created_at", { ascending: true });

  if (branchError) throw branchError;

  const branchIds = (branches ?? []).map((branch) => branch.id);

  const { data: accounts, error: accountError } = branchIds.length
    ? await supabase
        .from("accounts")
        .select("branch_id,code,name,type,normal_balance")
        .in("branch_id", branchIds)
    : { data: [], error: null };

  if (accountError) throw accountError;

  const { data: entries, error: entryError } = branchIds.length
    ? await supabase
        .from("journal_entries")
        .select("id,branch_id,entry_date,entry_type")
        .in("branch_id", branchIds)
    : { data: [], error: null };

  if (entryError) throw entryError;

  const entryIds = (entries ?? []).map((entry) => entry.id);

  const { data: lines, error: lineError } = entryIds.length
    ? await supabase
        .from("journal_lines")
        .select("entry_id,account_code,account_name,debit,credit")
        .in("entry_id", entryIds)
    : { data: [], error: null };

  if (lineError) throw lineError;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const accountsByBranchId = new Map<string, typeof accounts>();
  for (const account of accounts ?? []) {
    const current = accountsByBranchId.get(account.branch_id) ?? [];
    current.push(account);
    accountsByBranchId.set(account.branch_id, current);
  }

  const entriesByBranchId = new Map<string, typeof entries>();
  for (const entry of entries ?? []) {
    const current = entriesByBranchId.get(entry.branch_id) ?? [];
    current.push(entry);
    entriesByBranchId.set(entry.branch_id, current);
  }

  const linesByEntryId = new Map<string, typeof lines>();
  for (const line of lines ?? []) {
    const current = linesByEntryId.get(line.entry_id) ?? [];
    current.push(line);
    linesByEntryId.set(line.entry_id, current);
  }

  const branchStats = (branches ?? []).map((branch) => {
    const branchEntries = entriesByBranchId.get(branch.id) ?? [];
    const branchAccounts = (accountsByBranchId.get(branch.id) ?? []).map((account) => ({
      code: account.code,
      name: account.name,
      type: account.type,
      normalBalance: account.normal_balance,
    }));

    const thisMonthLines = branchEntries
      .filter((entry) => new Date(entry.entry_date) >= startOfMonth)
      .filter((entry) => entry.entry_type === "UMUM" || entry.entry_type === "PENYESUAIAN")
      .flatMap((entry) =>
        (linesByEntryId.get(entry.id) ?? []).map((line) => ({
          accountCode: line.account_code,
          accountName: line.account_name,
          debit: toNumber(line.debit),
          credit: toNumber(line.credit),
          entry: { entryType: entry.entry_type },
        }))
      );

    const balances = aggregateAccountBalances(thisMonthLines, branchAccounts);
    const stmt = calculateIncomeStatement(balances);

    return {
      id: branch.id,
      name: branch.name,
      address: branch.address,
      isActive: branch.is_active,
      revenue: stmt.totalRevenue,
      expense: stmt.totalExpense,
      netIncome: stmt.netIncome,
      entryCount: branchEntries.length,
    };
  });

  const totalRevenue = branchStats.reduce((s, b) => s + b.revenue, 0);
  const totalExpense = branchStats.reduce((s, b) => s + b.expense, 0);
  const totalNet = totalRevenue - totalExpense;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href="/businesses" className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-strong)]">
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Bisnis
      </Link>

      <PageHeader
        title={business.name}
        subtitle={`${business.type} � ${branchStats.length} cabang`}
        actions={<AddBranchDialog businessId={business.id} />}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <StatCard label="Pendapatan Bulan Ini" value={`Rp ${formatIDRFull(totalRevenue)}`} tone="success" />
        <StatCard label="Beban Bulan Ini" value={`Rp ${formatIDRFull(totalExpense)}`} tone="danger" />
        <StatCard
          label="Laba Bersih"
          value={`Rp ${formatIDRFull(Math.abs(totalNet))}${totalNet < 0 ? " (Rugi)" : ""}`}
          tone={totalNet >= 0 ? "brand" : "warning"}
        />
      </div>

      <section className="surface-1 border border-[var(--border)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-strong)]">Daftar Cabang</h2>
          <Badge variant="outline">{business.is_active ? "Bisnis Aktif" : "Bisnis Nonaktif"}</Badge>
        </div>

        {branchStats.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--text-muted)]">Belum ada cabang untuk bisnis ini.</div>
        ) : (
          <div className="space-y-2">
            {branchStats.map((branch) => (
              <Link key={branch.id} href={`/businesses/${business.id}/branches/${branch.id}`}>
                <article className="surface-2 group flex cursor-pointer items-center gap-3 border border-[var(--border)] px-3 py-2.5 transition-colors hover:bg-[var(--bg-elev-1)]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                    <MapPin className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-[var(--text-strong)]">{branch.name}</p>
                      <Badge variant="outline" className="text-[10px]">{branch.entryCount} entri</Badge>
                      <Badge variant="outline" className="text-[10px]">{branch.isActive ? "Aktif" : "Nonaktif"}</Badge>
                    </div>
                    {branch.address ? <p className="truncate text-xs text-[var(--text-muted)]">{branch.address}</p> : null}
                  </div>

                  <div className="text-right">
                    <p className={`text-sm font-semibold ${branch.netIncome >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                      {branch.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(branch.netIncome))}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">laba bulan ini</p>
                  </div>

                  <ChevronRight className="h-4 w-4 text-[var(--text-soft)] transition-transform group-hover:translate-x-0.5" />
                </article>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

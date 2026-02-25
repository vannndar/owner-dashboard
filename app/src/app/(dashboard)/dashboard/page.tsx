import { redirect } from "next/navigation";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Building2,
  MapPin,
  ArrowRight,
  CircleDollarSign,
  Minus,
} from "lucide-react";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { aggregateAccountBalances, calculateIncomeStatement } from "@/lib/accounting/reports";
import { DashboardChart } from "@/components/charts/DashboardChart";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DataPanel } from "@/components/ui/DataPanel";
import { Badge } from "@/components/ui/badge";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

async function getOwnerStats(userId: string) {
  const supabase = await createSupabaseServerClient();

  const { data: businesses, error: businessError } = await supabase
    .from("businesses")
    .select("id,name,type")
    .eq("owner_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (businessError) throw businessError;
  if (!businesses || businesses.length === 0) {
    return {
      businesses: [] as {
        id: string;
        name: string;
        type: string;
        branchCount: number;
        revenue: number;
        expense: number;
        netIncome: number;
      }[],
      totalRevenue: 0,
      totalExpense: 0,
      totalNetIncome: 0,
      totalBranches: 0,
      bizCount: 0,
    };
  }

  const businessIds = businesses.map((biz) => biz.id);

  const { data: branches, error: branchError } = await supabase
    .from("branches")
    .select("id,business_id,is_active")
    .in("business_id", businessIds)
    .eq("is_active", true);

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

  const linesByEntryId = new Map<string, typeof lines>();
  for (const line of lines ?? []) {
    const current = linesByEntryId.get(line.entry_id) ?? [];
    current.push(line);
    linesByEntryId.set(line.entry_id, current);
  }

  const entriesByBranchId = new Map<string, typeof entries>();
  for (const entry of entries ?? []) {
    const current = entriesByBranchId.get(entry.branch_id) ?? [];
    current.push(entry);
    entriesByBranchId.set(entry.branch_id, current);
  }

  const accountsByBranchId = new Map<string, typeof accounts>();
  for (const account of accounts ?? []) {
    const current = accountsByBranchId.get(account.branch_id) ?? [];
    current.push(account);
    accountsByBranchId.set(account.branch_id, current);
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const businessStats = businesses.map((biz) => {
    const bizBranches = (branches ?? []).filter((branch) => branch.business_id === biz.id);

    let totalRevenue = 0;
    let totalExpense = 0;

    for (const branch of bizBranches) {
      const branchAccounts = (accountsByBranchId.get(branch.id) ?? []).map((account) => ({
        code: account.code,
        name: account.name,
        type: account.type,
        normalBalance: account.normal_balance,
      }));

      const branchEntries = entriesByBranchId.get(branch.id) ?? [];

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

      const monthBalances = aggregateAccountBalances(thisMonthLines, branchAccounts);
      const stmt = calculateIncomeStatement(monthBalances);
      totalRevenue += stmt.totalRevenue;
      totalExpense += stmt.totalExpense;
    }

    return {
      id: biz.id,
      name: biz.name,
      type: biz.type,
      branchCount: bizBranches.length,
      revenue: totalRevenue,
      expense: totalExpense,
      netIncome: totalRevenue - totalExpense,
    };
  });

  const totalRevenue = businessStats.reduce((s, b) => s + b.revenue, 0);
  const totalExpense = businessStats.reduce((s, b) => s + b.expense, 0);
  const totalNetIncome = totalRevenue - totalExpense;
  const totalBranches = businessStats.reduce((s, b) => s + b.branchCount, 0);

  return {
    businesses: businessStats,
    totalRevenue,
    totalExpense,
    totalNetIncome,
    totalBranches,
    bizCount: businesses.length,
  };
}

export default async function DashboardPage() {
  const user = await requireAuthenticatedUser();
  if (!user.id) redirect("/login");

  const stats = await getOwnerStats(user.id);
  const now = new Date();
  const monthLabel = now.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Owner Dashboard"
        subtitle={`${stats.bizCount} bisnis • ${stats.totalBranches} cabang • Periode ${monthLabel}`}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Pendapatan"
          value={`Rp ${formatIDRFull(stats.totalRevenue)}`}
          icon={CircleDollarSign}
          tone="success"
        />
        <StatCard
          label="Total Beban"
          value={`Rp ${formatIDRFull(stats.totalExpense)}`}
          icon={Minus}
          tone="danger"
        />
        <StatCard
          label="Laba Bersih"
          value={`Rp ${formatIDRFull(Math.abs(stats.totalNetIncome))}${stats.totalNetIncome < 0 ? " (Rugi)" : ""}`}
          icon={stats.totalNetIncome >= 0 ? TrendingUp : TrendingDown}
          tone={stats.totalNetIncome >= 0 ? "brand" : "warning"}
        />
        <StatCard
          label="Total Cabang"
          value={String(stats.totalBranches)}
          icon={MapPin}
          tone="info"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <DataPanel
          className="lg:col-span-3"
          title="Tren Pendapatan vs Beban"
          subtitle="Real-time dari semua cabang aktif"
        >
          <DashboardChart
            revenue={stats.totalRevenue}
            expense={stats.totalExpense}
            netIncome={stats.totalNetIncome}
            variant="overview"
          />
        </DataPanel>

        <DataPanel
          className="lg:col-span-2"
          title="Bisnis Saya"
          subtitle="Urutan berdasarkan laba bersih"
          action={
            <Link
              href="/businesses"
              className="inline-flex items-center gap-1 text-xs text-[var(--brand)] transition-colors hover:text-[var(--brand-strong)]"
            >
              Lihat semua <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          <div className="space-y-2">
            {stats.businesses.length === 0 ? (
              <div className="py-8 text-center">
                <Building2 className="mx-auto mb-2 h-8 w-8 text-[var(--text-soft)]" />
                <p className="text-sm text-[var(--text-muted)]">Belum ada bisnis aktif</p>
              </div>
            ) : (
              stats.businesses
                .sort((a, b) => b.netIncome - a.netIncome)
                .map((biz) => (
                  <Link key={biz.id} href={`/businesses/${biz.id}`}>
                    <article className="surface-2 flex cursor-pointer items-center gap-3 border border-[var(--border)] px-3 py-2 transition-colors hover:bg-[var(--bg-elev-1)]">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-strong)]">{biz.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{biz.branchCount} cabang • {biz.type}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-xs font-semibold ${biz.netIncome >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                          {biz.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(biz.netIncome))}
                        </p>
                        <Badge variant="outline" className="mt-0.5 text-[10px]">
                          {biz.netIncome >= 0 ? "Laba" : "Rugi"}
                        </Badge>
                      </div>
                    </article>
                  </Link>
                ))
            )}
          </div>
        </DataPanel>
      </div>
    </div>
  );
}


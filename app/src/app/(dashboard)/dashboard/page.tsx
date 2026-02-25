import Link from "next/link";
import { unstable_cache } from "next/cache";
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
import { DashboardChart } from "@/components/charts/DashboardChart";
import { PeriodSwitcher } from "@/components/dashboard/PeriodSwitcher";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DataPanel } from "@/components/ui/DataPanel";
import { Badge } from "@/components/ui/badge";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAuthenticatedUser } from "@/lib/server/auth";
import {
  buildTrend,
  getPeriodRanges,
  summarizePeriod,
  type KpiDelta,
  type PeriodKey,
} from "@/lib/dashboard/metrics";
import { calculateDailyMetricsFromRaw, fetchDailyMetrics } from "@/lib/accounting/daily-metrics";

function parsePeriod(value: string | undefined): PeriodKey {
  if (value === "this_month" || value === "last_3_months" || value === "last_6_months" || value === "year_to_date") {
    return value;
  }
  return "this_month";
}

function periodLabel(period: PeriodKey): string {
  if (period === "last_3_months") return "Periode 3 bulan terakhir";
  if (period === "last_6_months") return "Periode 6 bulan terakhir";
  if (period === "year_to_date") return "Periode tahun berjalan";
  return "Periode bulan ini";
}

function deltaHint(delta: KpiDelta): string {
  if (delta.deltaPct === null) {
    return "Belum ada data pembanding";
  }
  const sign = delta.deltaPct >= 0 ? "+" : "";
  return `${sign}${delta.deltaPct.toFixed(1)}% vs periode sebelumnya`;
}

const getOwnerStats = unstable_cache(
  async (userId: string, period: PeriodKey) => {
    const supabase = createSupabaseAdminClient();
    const ranges = getPeriodRanges(period);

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
        topBranches: [] as { id: string; name: string; businessName: string; netIncome: number }[],
        trend: buildTrend([], ranges.trendFrom, ranges.currentTo),
        totalRevenue: 0,
        totalExpense: 0,
        totalNetIncome: 0,
        totalBranches: 0,
        bizCount: 0,
        revenueDelta: { current: 0, previous: 0, delta: 0, deltaPct: 0 },
        expenseDelta: { current: 0, previous: 0, delta: 0, deltaPct: 0 },
        netIncomeDelta: { current: 0, previous: 0, delta: 0, deltaPct: 0 },
      };
    }

    const businessIds = businesses.map((biz) => biz.id);

    const { data: branches, error: branchError } = await supabase
      .from("branches")
      .select("id,name,business_id,is_active")
      .in("business_id", businessIds)
      .eq("is_active", true);
    if (branchError) throw branchError;

    const branchIds = (branches ?? []).map((branch) => branch.id);
    let metricRows = [] as Awaited<ReturnType<typeof fetchDailyMetrics>>;

    if (branchIds.length > 0) {
      try {
        metricRows = await fetchDailyMetrics(supabase, branchIds, ranges.queryFrom, ranges.queryTo);
      } catch {
        metricRows = [];
      }

      if (metricRows.length === 0) {
        metricRows = await calculateDailyMetricsFromRaw(supabase, branchIds, ranges.queryFrom, ranges.queryTo);
      }
    }

    const periodSummary = summarizePeriod(metricRows, ranges);
    const trend = buildTrend(metricRows, ranges.trendFrom, ranges.currentTo);

    const branchSummaryMap = new Map<string, { revenue: number; expense: number; netIncome: number }>();
    for (const row of metricRows) {
      if (row.metricDate < ranges.currentFrom || row.metricDate > ranges.currentTo) continue;
      const current = branchSummaryMap.get(row.branchId) ?? { revenue: 0, expense: 0, netIncome: 0 };
      current.revenue += row.revenue;
      current.expense += row.expense;
      current.netIncome += row.netIncome;
      branchSummaryMap.set(row.branchId, current);
    }

    const branchByBusiness = new Map<string, { id: string; name: string; businessId: string }[]>();
    for (const branch of branches ?? []) {
      const current = branchByBusiness.get(branch.business_id) ?? [];
      current.push({
        id: branch.id,
        name: branch.name,
        businessId: branch.business_id,
      });
      branchByBusiness.set(branch.business_id, current);
    }

    const businessesSummary = businesses.map((biz) => {
      const bizBranches = branchByBusiness.get(biz.id) ?? [];
      const totals = bizBranches.reduce(
        (acc, branch) => {
          const branchTotals = branchSummaryMap.get(branch.id) ?? { revenue: 0, expense: 0, netIncome: 0 };
          acc.revenue += branchTotals.revenue;
          acc.expense += branchTotals.expense;
          acc.netIncome += branchTotals.netIncome;
          return acc;
        },
        { revenue: 0, expense: 0, netIncome: 0 }
      );

      return {
        id: biz.id,
        name: biz.name,
        type: biz.type,
        branchCount: bizBranches.length,
        revenue: totals.revenue,
        expense: totals.expense,
        netIncome: totals.netIncome,
      };
    });

    const branchBusinessName = new Map<string, string>();
    for (const biz of businesses) {
      for (const branch of branchByBusiness.get(biz.id) ?? []) {
        branchBusinessName.set(branch.id, biz.name);
      }
    }

    const topBranches = (branches ?? [])
      .map((branch) => ({
        id: branch.id,
        name: branch.name,
        businessName: branchBusinessName.get(branch.id) ?? "-",
        netIncome: branchSummaryMap.get(branch.id)?.netIncome ?? 0,
      }))
      .sort((a, b) => b.netIncome - a.netIncome)
      .slice(0, 6);

    return {
      businesses: businessesSummary,
      topBranches,
      trend,
      totalRevenue: periodSummary.current.revenue,
      totalExpense: periodSummary.current.expense,
      totalNetIncome: periodSummary.current.netIncome,
      totalBranches: branchIds.length,
      bizCount: businesses.length,
      revenueDelta: periodSummary.revenueDelta,
      expenseDelta: periodSummary.expenseDelta,
      netIncomeDelta: periodSummary.netIncomeDelta,
    };
  },
  ["owner-dashboard"],
  { revalidate: 120 }
);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await requireAuthenticatedUser();
  const params = await searchParams;
  const period = parsePeriod(params?.period);
  const stats = await getOwnerStats(user.id, period);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Owner Dashboard"
        subtitle={`${stats.bizCount} bisnis - ${stats.totalBranches} cabang - ${periodLabel(period)}`}
        actions={<PeriodSwitcher value={period} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Pendapatan"
          value={`Rp ${formatIDRFull(stats.totalRevenue)}`}
          icon={CircleDollarSign}
          tone="success"
          hint={deltaHint(stats.revenueDelta)}
        />
        <StatCard
          label="Total Beban"
          value={`Rp ${formatIDRFull(stats.totalExpense)}`}
          icon={Minus}
          tone="danger"
          hint={deltaHint(stats.expenseDelta)}
        />
        <StatCard
          label="Laba Bersih"
          value={`Rp ${formatIDRFull(Math.abs(stats.totalNetIncome))}${stats.totalNetIncome < 0 ? " (Rugi)" : ""}`}
          icon={stats.totalNetIncome >= 0 ? TrendingUp : TrendingDown}
          tone={stats.totalNetIncome >= 0 ? "brand" : "warning"}
          hint={deltaHint(stats.netIncomeDelta)}
        />
        <StatCard
          label="Total Cabang"
          value={String(stats.totalBranches)}
          icon={MapPin}
          tone="info"
          hint="Cakupan cabang aktif"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <DataPanel
          className="lg:col-span-3"
          title="Tren 6 Bulan Pendapatan vs Beban"
          subtitle="Ringkasan bulanan dari seluruh cabang aktif"
        >
          <DashboardChart data={stats.trend} />
        </DataPanel>

        <DataPanel
          className="lg:col-span-2"
          title="Kontribusi Cabang"
          subtitle="Urutan berdasarkan laba bersih pada periode aktif"
        >
          <div className="space-y-2">
            {stats.topBranches.length === 0 ? (
              <div className="py-8 text-center">
                <MapPin className="mx-auto mb-2 h-8 w-8 text-[var(--text-soft)]" />
                <p className="text-sm text-[var(--text-muted)]">Belum ada kontribusi cabang</p>
              </div>
            ) : (
              stats.topBranches.map((branch) => (
                <article
                  key={branch.id}
                  className="surface-2 flex items-center gap-3 border border-[var(--border)] px-3 py-2"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--text-strong)]">{branch.name}</p>
                    <p className="truncate text-xs text-[var(--text-muted)]">{branch.businessName}</p>
                  </div>
                  <p
                    className={`text-xs font-semibold ${branch.netIncome >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
                  >
                    {branch.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(branch.netIncome))}
                  </p>
                </article>
              ))
            )}
          </div>
        </DataPanel>
      </div>

      <DataPanel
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
            [...stats.businesses]
              .sort((a, b) => b.netIncome - a.netIncome)
              .map((biz) => (
                <Link key={biz.id} href={`/businesses/${biz.id}`}>
                  <article className="surface-2 flex cursor-pointer items-center gap-3 border border-[var(--border)] px-3 py-2 transition-colors hover:bg-[var(--bg-elev-1)]">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-strong)]">{biz.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {biz.branchCount} cabang - {biz.type}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-xs font-semibold ${biz.netIncome >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
                      >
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
  );
}

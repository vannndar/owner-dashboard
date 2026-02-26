import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, ChevronRight } from "lucide-react";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { AddBranchDialog } from "@/components/businesses/AddBranchDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";
import { getPeriodRanges } from "@/lib/dashboard/metrics";
import { calculateDailyMetricsFromRaw, fetchDailyMetrics } from "@/lib/accounting/daily-metrics";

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

  const ranges = getPeriodRanges("this_month");
  const branchIds = (branches ?? []).map((branch) => branch.id);

  let metricRows = [] as Awaited<ReturnType<typeof fetchDailyMetrics>>;
  if (branchIds.length > 0) {
    try {
      metricRows = await fetchDailyMetrics(supabase, branchIds, ranges.currentFrom, ranges.currentTo);
    } catch {
      metricRows = [];
    }

    if (metricRows.length === 0) {
      metricRows = await calculateDailyMetricsFromRaw(supabase, branchIds, ranges.currentFrom, ranges.currentTo);
    }
  }

  const metricsByBranch = new Map<string, { revenue: number; expense: number; netIncome: number; entriesCount: number }>();
  for (const row of metricRows) {
    const current = metricsByBranch.get(row.branchId) ?? { revenue: 0, expense: 0, netIncome: 0, entriesCount: 0 };
    current.revenue += row.revenue;
    current.expense += row.expense;
    current.netIncome += row.netIncome;
    current.entriesCount += row.entriesCount;
    metricsByBranch.set(row.branchId, current);
  }

  const branchStats = (branches ?? []).map((branch) => {
    const totals = metricsByBranch.get(branch.id) ?? { revenue: 0, expense: 0, netIncome: 0, entriesCount: 0 };
    return {
      id: branch.id,
      name: branch.name,
      address: branch.address,
      isActive: branch.is_active,
      revenue: totals.revenue,
      expense: totals.expense,
      netIncome: totals.netIncome,
      entryCount: totals.entriesCount,
    };
  });

  const totalRevenue = branchStats.reduce((sum, branch) => sum + branch.revenue, 0);
  const totalExpense = branchStats.reduce((sum, branch) => sum + branch.expense, 0);
  const totalNet = totalRevenue - totalExpense;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link
        href="/businesses"
        className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-strong)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Bisnis
      </Link>

      <PageHeader
        title={business.name}
        subtitle={`${business.type} - ${branchStats.length} cabang`}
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
              <Link key={branch.id} href={`/businesses/${business.id}/branches/${branch.id}/dashboard`}>
                <article className="surface-2 group flex cursor-pointer items-center gap-3 border border-[var(--border)] px-3 py-2.5 transition-colors hover:bg-[var(--bg-elev-1)]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                    <MapPin className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-[var(--text-strong)]">{branch.name}</p>
                      <Badge variant="outline" className="text-[10px]">
                        {branch.entryCount} entri
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {branch.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    {branch.address ? (
                      <p className="truncate text-xs text-[var(--text-muted)]">{branch.address}</p>
                    ) : null}
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-sm font-semibold ${branch.netIncome >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
                    >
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

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, ChevronRight } from "lucide-react";
import { aggregateAccountBalances, calculateIncomeStatement } from "@/lib/accounting/reports";
import { formatIDRFull } from "@/lib/accounting/ledger";
import { AddBranchDialog } from "@/components/businesses/AddBranchDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/ui/StatCard";

export const dynamic = "force-dynamic";

export default async function BusinessDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const business = await prisma.business.findFirst({
    where: { id, ownerId: session.user.id },
    include: {
      branches: {
        include: {
          accounts: true,
          journalEntries: { include: { lines: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!business) notFound();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const branchStats = business.branches.map((branch) => {
    const thisMonthLines = branch.journalEntries
      .filter((e) => new Date(e.date) >= startOfMonth && (e.entryType === "UMUM" || e.entryType === "PENYESUAIAN"))
      .flatMap((e) => e.lines.map((l) => ({ ...l, entry: e })));

    const balances = aggregateAccountBalances(thisMonthLines, branch.accounts);
    const stmt = calculateIncomeStatement(balances);

    return {
      id: branch.id,
      name: branch.name,
      address: branch.address,
      isActive: branch.isActive,
      revenue: stmt.totalRevenue,
      expense: stmt.totalExpense,
      netIncome: stmt.netIncome,
      entryCount: branch.journalEntries.length,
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
        subtitle={`${business.type} • ${business.branches.length} cabang`}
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
          <Badge variant="outline">{business.isActive ? "Bisnis Aktif" : "Bisnis Nonaktif"}</Badge>
        </div>

        {business.branches.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--text-muted)]">Belum ada cabang untuk bisnis ini.</div>
        ) : (
          <div className="space-y-2">
            {business.branches.map((branch, idx) => {
              const stat = branchStats[idx];
              return (
                <Link key={branch.id} href={`/businesses/${business.id}/branches/${branch.id}`}>
                  <article className="surface-2 group flex cursor-pointer items-center gap-3 border border-[var(--border)] px-3 py-2.5 transition-colors hover:bg-[var(--bg-elev-1)]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                      <MapPin className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-[var(--text-strong)]">{branch.name}</p>
                        <Badge variant="outline" className="text-[10px]">{stat.entryCount} entri</Badge>
                        <Badge variant="outline" className="text-[10px]">{branch.isActive ? "Aktif" : "Nonaktif"}</Badge>
                      </div>
                      {branch.address ? <p className="truncate text-xs text-[var(--text-muted)]">{branch.address}</p> : null}
                    </div>

                    <div className="text-right">
                      <p className={`text-sm font-semibold ${stat.netIncome >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                        {stat.netIncome >= 0 ? "+" : "-"}Rp {formatIDRFull(Math.abs(stat.netIncome))}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">laba bulan ini</p>
                    </div>

                    <ChevronRight className="h-4 w-4 text-[var(--text-soft)] transition-transform group-hover:translate-x-0.5" />
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

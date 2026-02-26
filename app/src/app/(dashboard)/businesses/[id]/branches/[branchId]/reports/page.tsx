import Link from "next/link";
import { PeriodSwitcher } from "@/components/dashboard/PeriodSwitcher";
import { getPeriodRanges } from "@/lib/dashboard/metrics";
import { TrialBalanceTable } from "@/components/accounting/TrialBalanceTable";
import { IncomeStatementView } from "@/components/accounting/IncomeStatementView";
import { BalanceSheetView } from "@/components/accounting/BalanceSheetView";
import { ReportExportButtons } from "@/components/accounting/ReportExportButtons";
import {
  computeReportsFromEntries,
  loadBranchAccountingBundle,
  loadBranchWorkspaceContext,
  parsePeriod,
} from "@/lib/accounting/branch-workspace";
import { requireAuthenticatedUser } from "@/lib/server/auth";

type ReportView = "income" | "balance" | "trial-balance";

function parseReportView(value: string | undefined): ReportView {
  if (value === "income" || value === "balance" || value === "trial-balance") {
    return value;
  }
  return "income";
}

const reportTabs: Array<{ key: ReportView; label: string }> = [
  { key: "income", label: "Laba Rugi" },
  { key: "balance", label: "Neraca" },
  { key: "trial-balance", label: "Neraca Saldo" },
];

export default async function BranchReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; branchId: string }>;
  searchParams: Promise<{ period?: string; report?: string }>;
}) {
  const { id, branchId } = await params;
  const query = await searchParams;
  const period = parsePeriod(query.period);
  const reportView = parseReportView(query.report);
  const user = await requireAuthenticatedUser();

  const [bundle, context] = await Promise.all([
    loadBranchAccountingBundle(branchId),
    loadBranchWorkspaceContext({ ownerId: user.id, businessId: id, branchId }),
  ]);

  const ranges = getPeriodRanges(period);
  const reports = computeReportsFromEntries(bundle.accounts, bundle.journalEntries, {
    from: ranges.currentFrom,
    to: ranges.currentTo,
  });

  const basePath = `/businesses/${id}/branches/${branchId}/reports`;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <section className="surface-1 border border-[var(--border)] px-4 py-3">
        <div className="mb-2 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-strong)]">Financial Reports</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Laporan periode {ranges.currentFrom} s.d. {ranges.currentTo}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PeriodSwitcher value={period} />
            <ReportExportButtons
              branchName={context.branchName}
              reportView={reportView}
              trialBalance={reports.trialBalance}
              postClosingTrialBalance={reports.postClosingTrialBalance}
              incomeStatement={reports.incomeStatement}
              balanceSheet={reports.balanceSheet}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {reportTabs.map((tab) => {
            const href = `${basePath}?period=${period}&report=${tab.key}`;
            const active = tab.key === reportView;
            return (
              <Link
                key={tab.key}
                href={href}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[color:oklch(from_var(--brand)_l_c_h_/0.35)] bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                    : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="min-h-0 flex-1 overflow-hidden">
        {reportView === "income" ? (
          <IncomeStatementView data={reports.incomeStatement} branchName={context.branchName} />
        ) : null}
        {reportView === "balance" ? (
          <BalanceSheetView data={reports.balanceSheet} branchName={context.branchName} />
        ) : null}
        {reportView === "trial-balance" ? (
          <TrialBalanceTable
            adjusted={reports.trialBalance}
            postClosing={reports.postClosingTrialBalance}
            branchName={context.branchName}
            density="compact"
          />
        ) : null}
      </div>
    </div>
  );
}

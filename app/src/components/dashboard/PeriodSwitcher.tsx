"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { PeriodKey } from "@/lib/dashboard/metrics";

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "this_month", label: "Bulan Ini" },
  { key: "last_3_months", label: "3 Bulan" },
  { key: "last_6_months", label: "6 Bulan" },
  { key: "year_to_date", label: "YTD" },
];

export function PeriodSwitcher({ value }: { value: PeriodKey }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleChange = (nextValue: PeriodKey) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", nextValue);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-elev-2)] p-1">
      {PERIODS.map((period) => (
        <button
          key={period.key}
          type="button"
          onClick={() => handleChange(period.key)}
          className={cn(
            "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
            value === period.key
              ? "bg-[var(--interactive-active)] text-[var(--brand-strong)]"
              : "text-[var(--text-muted)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
          )}
          aria-pressed={value === period.key}
        >
          {period.label}
        </button>
      ))}
    </div>
  );
}


import type { ComponentType } from "react";
import { cn } from "@/lib/utils";
import type { UiTone } from "@/lib/ui/types";

const toneStyles: Record<UiTone, string> = {
  default: "border-[var(--border)] text-[var(--text-strong)]",
  brand: "border-sky-500/35 text-[var(--brand-strong)]",
  success: "border-emerald-500/35 text-[var(--success)]",
  danger: "border-red-500/35 text-[var(--danger)]",
  warning: "border-amber-500/35 text-[var(--warning)]",
  info: "border-cyan-500/35 text-[var(--info)]",
};

interface StatCardProps {
  label: string;
  value: string;
  icon?: ComponentType<{ className?: string }>;
  hint?: string;
  tone?: UiTone;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "default",
  className,
}: StatCardProps) {
  return (
    <article
      className={cn(
        "surface-1 border px-4 py-3",
        toneStyles[tone],
        className
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-soft)]">{label}</p>
        {Icon ? <Icon className="h-4 w-4" /> : null}
      </div>
      <p className="font-mono text-xl font-semibold tabular-nums leading-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--text-muted)]">{hint}</p> : null}
    </article>
  );
}

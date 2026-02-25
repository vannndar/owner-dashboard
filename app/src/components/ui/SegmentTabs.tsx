"use client";

import { cn } from "@/lib/utils";
import type { ColorTone } from "@/lib/ui/types";

interface SegmentItem {
  value: string;
  label: string;
}

interface SegmentTabsProps {
  value: string;
  onChange: (value: string) => void;
  items: SegmentItem[];
  tone?: ColorTone;
  className?: string;
}

const activeClass: Record<ColorTone, string> = {
  brand: "bg-[var(--brand-soft)] text-[var(--brand-strong)]",
  positive: "bg-emerald-500/15 text-[var(--tone-positive)]",
  negative: "bg-red-500/15 text-[var(--tone-negative)]",
  warning: "bg-amber-500/15 text-[var(--tone-warning)]",
  info: "bg-cyan-500/15 text-[var(--tone-info)]",
  muted: "bg-[var(--interactive-active)] text-[var(--text-strong)]",
};

export function SegmentTabs({ value, onChange, items, tone = "brand", className }: SegmentTabsProps) {
  return (
    <div className={cn("surface-2 flex w-full gap-1 border border-[var(--border)] p-1", className)}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            aria-pressed={active}
            className={cn(
              "w-full rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              active
                ? activeClass[tone]
                : "text-[var(--text-muted)] hover:bg-[var(--bg-elev-1)] hover:text-[var(--text-strong)]"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

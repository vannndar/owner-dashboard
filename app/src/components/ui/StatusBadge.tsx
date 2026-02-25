import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ColorTone } from "@/lib/ui/types";

const toneClass: Record<ColorTone, string> = {
  brand: "border-[color:oklch(from_var(--brand)_l_c_h_/0.35)] text-[var(--brand-strong)]",
  positive: "border-emerald-500/35 text-[var(--tone-positive)]",
  negative: "border-red-500/35 text-[var(--tone-negative)]",
  warning: "border-amber-500/35 text-[var(--tone-warning)]",
  info: "border-cyan-500/35 text-[var(--tone-info)]",
  muted: "border-[var(--border)] text-[var(--text-muted)]",
};

interface StatusBadgeProps {
  tone?: ColorTone;
  size?: "sm" | "md";
  className?: string;
  children: React.ReactNode;
}

export function StatusBadge({ tone = "muted", size = "md", className, children }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium",
        size === "sm" ? "h-4 px-1.5 py-0 text-[10px]" : "h-5 px-2 py-0 text-xs",
        toneClass[tone],
        className
      )}
    >
      {children}
    </Badge>
  );
}

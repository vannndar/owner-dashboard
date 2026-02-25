import { cn } from "@/lib/utils";
import type { ColorTone } from "@/lib/ui/types";

const toneClass: Record<ColorTone, string> = {
  brand: "text-[var(--brand)]",
  positive: "text-[var(--tone-positive)]",
  negative: "text-[var(--tone-negative)]",
  warning: "text-[var(--tone-warning)]",
  info: "text-[var(--tone-info)]",
  muted: "text-[var(--text-muted)]",
};

interface ToneTextProps {
  as?: "span" | "p" | "div" | "code";
  tone?: ColorTone;
  className?: string;
  children: React.ReactNode;
}

export function ToneText({ as = "span", tone = "muted", className, children }: ToneTextProps) {
  const Comp = as;
  return <Comp className={cn(toneClass[tone], className)}>{children}</Comp>;
}

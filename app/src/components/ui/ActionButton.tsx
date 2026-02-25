import { Button, type buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { VariantProps } from "class-variance-authority";
import type { ColorTone } from "@/lib/ui/types";
import type { ComponentProps } from "react";

const toneClass: Record<ColorTone, string> = {
  brand: "bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]",
  positive: "bg-[var(--tone-positive)] text-white hover:opacity-90",
  negative: "bg-[var(--tone-negative)] text-white hover:opacity-90",
  warning: "bg-[var(--tone-warning)] text-[var(--text-strong)] hover:opacity-90",
  info: "bg-[var(--tone-info)] text-white hover:opacity-90",
  muted: "bg-[var(--interactive-default)] text-[var(--text-strong)] hover:bg-[var(--interactive-hover)]",
};

interface ActionButtonProps
  extends ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  tone?: ColorTone;
}

export function ActionButton({ tone = "brand", className, variant = "default", ...props }: ActionButtonProps) {
  return <Button variant={variant} className={cn(toneClass[tone], className)} {...props} />;
}

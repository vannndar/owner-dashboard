import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

export function DataTable({ className, ...props }: ComponentProps<"table">) {
  return <table className={cn("w-full min-w-[520px] text-sm", className)} {...props} />;
}

export function DataTableHeader({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={cn("sticky top-0 z-10 bg-[var(--bg-elev-1)]", className)} {...props} />;
}

export function DataTableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cn(
        "border-b border-[var(--border)] transition-colors hover:bg-[var(--interactive-hover)]",
        className
      )}
      {...props}
    />
  );
}

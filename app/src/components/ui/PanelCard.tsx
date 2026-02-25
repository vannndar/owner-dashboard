import { cn } from "@/lib/utils";

interface PanelCardProps {
  children: React.ReactNode;
  className?: string;
}

export function PanelCard({ children, className }: PanelCardProps) {
  return <section className={cn("surface-1 border border-[var(--border)]", className)}>{children}</section>;
}

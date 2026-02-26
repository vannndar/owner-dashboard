import Link from "next/link";
import { ArrowLeft, Key, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BranchWorkspaceContext } from "@/lib/accounting/branch-workspace";

interface BranchWorkspaceHeaderProps {
  context: BranchWorkspaceContext;
}

export function BranchWorkspaceHeader({ context }: BranchWorkspaceHeaderProps) {
  return (
    <section className="surface-1 border border-[var(--border)] px-4 py-3">
      <Link
        href={`/businesses/${context.businessId}`}
        className="mb-2 inline-flex items-center gap-2 text-xs text-[var(--text-muted)] hover:text-[var(--text-strong)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {context.businessName}
      </Link>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="mb-0.5 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[var(--brand)]" />
            <h1 className="text-base font-semibold text-[var(--text-strong)]">{context.branchName}</h1>
            <Badge variant="outline" className="text-[10px]">
              {context.branchIsActive ? "Aktif" : "Nonaktif"}
            </Badge>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {context.branchAddress ?? "Alamat cabang belum diset"}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elev-2)] px-3 py-1.5 text-xs">
          <Key className="h-3 w-3 text-[var(--text-muted)]" />
          <span className="text-[var(--text-muted)]">API Key:</span>
          <code className="text-[var(--brand)]">********{context.branchApiKeyLast4}</code>
        </div>
      </div>
    </section>
  );
}

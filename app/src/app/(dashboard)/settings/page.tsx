import { redirect } from "next/navigation";
import { Key, Building2, MapPin } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PanelCard } from "@/components/ui/PanelCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToneText } from "@/components/ui/ToneText";
import { RotateApiKeyDialog } from "@/components/settings/RotateApiKeyDialog";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/auth";

export default async function SettingsPage() {
  const user = await requireAuthenticatedUser();
  if (!user.id) redirect("/login");

  const supabase = await createSupabaseServerClient();

  const { data: businesses, error: businessError } = await supabase
    .from("businesses")
    .select("id,name,type,created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });

  if (businessError) throw businessError;

  const businessIds = (businesses ?? []).map((biz) => biz.id);
  const { data: branches, error: branchError } = businessIds.length
    ? await supabase
        .from("branches")
        .select("id,name,business_id,api_key_last4,created_at")
        .in("business_id", businessIds)
        .order("created_at", { ascending: true })
    : { data: [], error: null };

  if (branchError) throw branchError;

  const branchesByBusinessId = new Map<string, typeof branches>();
  for (const branch of branches ?? []) {
    const current = branchesByBusinessId.get(branch.business_id) ?? [];
    current.push(branch);
    branchesByBusinessId.set(branch.business_id, current);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader title="Pengaturan" subtitle="Kelola akun, bisnis, dan API key" />

      <PanelCard className="p-5">
        <div className="mb-4 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand)] text-xl font-bold text-white">
            {user.name?.charAt(0).toUpperCase() ?? "O"}
          </div>
          <div>
            <p className="font-semibold text-[var(--text-strong)]">{user.name}</p>
            <ToneText as="p" className="text-sm">
              {user.email}
            </ToneText>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Bisnis", val: businesses?.length ?? 0 },
            {
              label: "Total Cabang",
              val: (businesses ?? []).reduce(
                (sum, biz) => sum + (branchesByBusinessId.get(biz.id)?.length ?? 0),
                0
              ),
            },
            { label: "Auth", val: "Supabase Auth" },
          ].map((stat) => (
            <div key={stat.label} className="surface-2 border border-[var(--border)] p-3 text-center">
              <ToneText as="p" className="text-xs">
                {stat.label}
              </ToneText>
              <p className="mt-0.5 text-sm font-semibold text-[var(--text-strong)]">{stat.val}</p>
            </div>
          ))}
        </div>
      </PanelCard>

      <PanelCard className="p-5">
        <div className="mb-3">
          <p className="mb-1 flex items-center gap-2 text-base font-semibold text-[var(--text-strong)]">
            <Key className="h-4 w-4 text-[var(--brand)]" /> API Key Management
          </p>
          <ToneText as="p" className="text-xs">
            API key disimpan dalam bentuk hash untuk keamanan. Hanya 4 karakter terakhir yang ditampilkan.
            Header:{" "}
            <code className="rounded bg-[var(--bg-elev-2)] px-1 text-[var(--brand)]">
              X-API-Key: YOUR_KEY
            </code>
          </ToneText>
        </div>

        <div className="space-y-4">
          {(businesses ?? []).map((biz) => {
            const bizBranches = branchesByBusinessId.get(biz.id) ?? [];
            return (
              <div key={biz.id}>
                <div className="mb-2 flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-[var(--brand)]" />
                  <p className="text-sm font-medium text-[var(--text-strong)]">{biz.name}</p>
                  <StatusBadge size="sm">{biz.type}</StatusBadge>
                </div>

                <div className="space-y-2 pl-5">
                  {bizBranches.length === 0 ? (
                    <ToneText as="p" className="text-xs italic">
                      Belum ada cabang
                    </ToneText>
                  ) : (
                    bizBranches.map((branch) => (
                      <div
                        key={branch.id}
                        className="surface-2 flex items-center gap-3 border border-[var(--border)] px-3 py-2.5"
                      >
                        <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-[var(--text-muted)]" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[var(--text-strong)]">{branch.name}</p>
                          <code className="break-all font-mono text-[11px] text-[var(--brand)]">
                            ********{branch.api_key_last4}
                          </code>
                        </div>
                        <RotateApiKeyDialog branchId={branch.id} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </PanelCard>

      <PanelCard className="p-5">
        <p className="mb-3 text-base font-semibold text-[var(--text-strong)]">Panduan Integrasi API</p>
        <div className="space-y-3">
          <div className="surface-2 border border-[var(--border)] p-4">
            <ToneText as="p" className="mb-2 text-xs font-semibold uppercase tracking-wider">
              Endpoint Sync Jurnal
            </ToneText>
            <code className="block font-mono text-xs text-[var(--brand)]">POST /api/v1/sync/journal</code>
            <ToneText as="code" className="mt-1 block font-mono text-xs">
              Header: X-API-Key: {"<branch_api_key>"}
            </ToneText>
          </div>
          <div className="surface-2 border border-[var(--border)] p-4">
            <ToneText as="p" className="mb-2 text-xs font-semibold uppercase tracking-wider">
              Endpoint Sync Chart of Accounts
            </ToneText>
            <code className="block font-mono text-xs text-[var(--brand)]">POST /api/v1/sync/accounts</code>
            <ToneText as="code" className="mt-1 block font-mono text-xs">
              Header: X-API-Key: {"<branch_api_key>"}
            </ToneText>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}


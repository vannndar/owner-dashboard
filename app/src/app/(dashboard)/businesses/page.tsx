import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, MapPin, Plus, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";

export const dynamic = "force-dynamic";

export default async function BusinessesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const businesses = await prisma.business.findMany({
    where: { ownerId: session.user.id },
    include: {
      branches: { where: { isActive: true }, select: { id: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="Bisnis Saya"
        subtitle={`${businesses.length} bisnis terdaftar`}
        actions={
          <Link href="/businesses/new">
            <Button className="gap-2 bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]">
              <Plus className="h-4 w-4" /> Tambah Bisnis
            </Button>
          </Link>
        }
      />

      {businesses.length === 0 ? (
        <div className="surface-1 border border-dashed border-[var(--border)] px-6 py-14 text-center">
          <Building2 className="mx-auto mb-3 h-12 w-12 text-[var(--text-soft)]" />
          <p className="font-medium text-[var(--text-strong)]">Belum ada bisnis</p>
          <p className="mb-4 text-sm text-[var(--text-muted)]">Tambahkan bisnis pertama untuk mulai monitoring</p>
          <Link href="/businesses/new">
            <Button className="gap-2 bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]">
              <Plus className="h-4 w-4" /> Tambah Bisnis Pertama
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {businesses.map((biz) => (
            <Link key={biz.id} href={`/businesses/${biz.id}`}>
              <article className="surface-1 group flex cursor-pointer items-center gap-4 border border-[var(--border)] px-4 py-3 transition-colors hover:bg-[var(--bg-elev-2)]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Building2 className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-[var(--text-strong)]">{biz.name}</h3>
                    <Badge variant="outline" className="text-[10px]">
                      {biz.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </div>
                  <p className="text-sm text-[var(--text-muted)]">
                    {biz.type} • {biz.branches.length} cabang aktif
                  </p>
                  {biz.branches.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {biz.branches.slice(0, 3).map((b) => (
                        <span
                          key={b.id}
                          className="rounded-full border border-[var(--border)] bg-[var(--bg-elev-2)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]"
                        >
                          {b.name}
                        </span>
                      ))}
                      {biz.branches.length > 3 ? (
                        <span className="text-[10px] text-[var(--text-muted)]">+{biz.branches.length - 3} lainnya</span>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 text-[var(--text-soft)]">
                  <MapPin className="h-4 w-4" />
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </article>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

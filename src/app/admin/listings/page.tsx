import { redirect } from "next/navigation";
import { AdminNav, Panel } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ModerateButtons } from "./moderate";

export const dynamic = "force-dynamic";

export default async function AdminListings() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login?next=/admin/listings");
  }
  const listings = await prisma.listing.findMany({
    include: { owner: true, category: true },
    orderBy: { updatedAt: "desc" },
    take: 80,
  });
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <AdminNav />
      <div className="flex-1 space-y-3">
        <h1 className="display text-4xl">Moderation</h1>
        {listings.map((l) => (
          <Panel key={l.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-medium">{l.title}</h2>
                <p className="text-sm text-muted">
                  {l.category.name} · {l.owner.phone} · {l.status} {l.featured ? "· featured" : ""}
                </p>
              </div>
              <ModerateButtons id={l.id} />
            </div>
          </Panel>
        ))}
      </div>
    </main>
  );
}

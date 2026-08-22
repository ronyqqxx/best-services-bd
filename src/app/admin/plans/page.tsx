import { redirect } from "next/navigation";
import { AdminNav, Panel } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPlans() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login?next=/admin/plans");
  }
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <AdminNav />
      <div className="flex-1 space-y-3">
        <h1 className="display text-4xl">Plans</h1>
        {plans.map((p) => (
          <Panel key={p.id}>
            <h2 className="display text-2xl">{p.name}</h2>
            <p className="text-sm text-muted">
              {formatBdt(p.priceBdt)} · listings {p.listingLimit} · featured {p.featuredLimit} · bulk{" "}
              {p.bulkLimit} · OCR pages {p.ocrPageLimit}
            </p>
            <ul className="mt-2 text-sm">
              {(JSON.parse(p.featuresJson) as string[]).map((f) => (
                <li key={f}>· {f}</li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </main>
  );
}

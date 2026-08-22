import { redirect } from "next/navigation";
import Link from "next/link";
import { DashNav, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";
import { effectiveLimits, isPlanActive } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login?next=/dashboard");
  }
  const [listings, payments, ocr] = await Promise.all([
    prisma.listing.count({ where: { ownerId: user.id } }),
    prisma.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3, include: { plan: true } }),
    prisma.ocrJob.count({ where: { userId: user.id } }),
  ]);
  const limits = effectiveLimits(
    user.plan
      ? {
          slug: user.plan.slug,
          listingLimit: user.plan.listingLimit,
          featuredLimit: user.plan.featuredLimit,
          bulkLimit: user.plan.bulkLimit,
          ocrPageLimit: user.plan.ocrPageLimit,
          canBulkPublish: user.plan.canBulkPublish,
          canOcr: user.plan.canOcr,
        }
      : null,
  );

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={user.role} />
      <div className="flex-1 space-y-4">
        <h1 className="display text-4xl">Dashboard</h1>
        <p className="text-muted">
          {user.businessName || user.name || user.phone} · {user.plan?.name ?? "Free"} ·{" "}
          {limits.slug === "free" || isPlanActive(user.planExpiresAt) ? "Active" : "Expired"}
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          <Panel>
            <div className="text-sm text-muted">Listings</div>
            <div className="display text-3xl">{listings}</div>
            <div className="text-xs text-muted">Limit {limits.listingLimit === -1 ? "∞" : limits.listingLimit}</div>
          </Panel>
          <Panel>
            <div className="text-sm text-muted">OCR jobs</div>
            <div className="display text-3xl">{ocr}</div>
            <div className="text-xs text-muted">{limits.ocrPageLimit === -1 ? "Unlimited" : `${limits.ocrPageLimit} pages/mo`}</div>
          </Panel>
          <Panel>
            <div className="text-sm text-muted">Bulk</div>
            <div className="display text-3xl">{limits.canBulkPublish ? "On" : "Off"}</div>
            <Link href="/pricing" className="text-xs text-green">
              Upgrade
            </Link>
          </Panel>
        </div>
        <Panel>
          <h2 className="display text-2xl">Recent payments</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between">
                <span>
                  {p.plan.name} · {p.method} · {p.status}
                </span>
                <span>{formatBdt(p.amountBdt)}</span>
              </li>
            ))}
            {!payments.length && <li className="text-muted">No payments yet.</li>}
          </ul>
        </Panel>
      </div>
    </main>
  );
}

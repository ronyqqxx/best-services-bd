import { redirect } from "next/navigation";
import { AdminNav, Panel } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login?next=/admin");
  }
  const [users, listings, pending, ocrJobs, revenue] = await Promise.all([
    prisma.user.count(),
    prisma.listing.count(),
    prisma.listing.count({ where: { status: "PENDING" } }),
    prisma.ocrJob.count(),
    prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amountBdt: true } }),
  ]);
  const recent = await prisma.listing.findMany({
    include: { owner: true },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <AdminNav />
      <div className="flex-1 space-y-4">
        <h1 className="display text-4xl">Admin panel</h1>
        <div className="grid gap-3 md:grid-cols-4">
          <Panel>
            <div className="text-xs text-muted">Users</div>
            <div className="display text-3xl">{users}</div>
          </Panel>
          <Panel>
            <div className="text-xs text-muted">Listings</div>
            <div className="display text-3xl">{listings}</div>
          </Panel>
          <Panel>
            <div className="text-xs text-muted">Pending</div>
            <div className="display text-3xl">{pending}</div>
          </Panel>
          <Panel>
            <div className="text-xs text-muted">Paid revenue</div>
            <div className="display text-3xl">{formatBdt(revenue._sum.amountBdt ?? 0)}</div>
          </Panel>
        </div>
        <Panel>
          <h2 className="display text-2xl">Latest listings</h2>
          <p className="text-xs text-muted">{ocrJobs} OCR jobs processed</p>
          <ul className="mt-3 space-y-2 text-sm">
            {recent.map((l) => (
              <li key={l.id}>
                {l.title} · {l.status} · {l.owner.phone}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </main>
  );
}

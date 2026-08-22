import Link from "next/link";
import { redirect } from "next/navigation";
import { DashNav, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login?next=/dashboard/billing");
  }
  const payments = await prisma.payment.findMany({
    where: { userId: user.id },
    include: { plan: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={user.role} />
      <div className="flex-1 space-y-4">
        <h1 className="display text-4xl">Billing</h1>
        <p className="text-muted">
          Current plan: {user.plan?.name ?? "Free"}{" "}
          {user.planExpiresAt ? `until ${user.planExpiresAt.toLocaleDateString()}` : ""}
        </p>
        <Link href="/pricing" className="text-sm text-green">
          Change plan / pay
        </Link>
        <Panel>
          <h2 className="display text-2xl">Payment history</h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2">Plan</th>
                <th>Method</th>
                <th>Status</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="py-2">{p.plan.name}</td>
                  <td>{p.method}</td>
                  <td>{p.status}</td>
                  <td>{formatBdt(p.amountBdt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </main>
  );
}

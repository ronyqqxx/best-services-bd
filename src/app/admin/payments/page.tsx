import { redirect } from "next/navigation";
import { AdminNav } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPayments() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login?next=/admin/payments");
  }
  const payments = await prisma.payment.findMany({
    include: { user: true, plan: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <AdminNav />
      <div className="flex-1">
        <h1 className="display text-4xl">Payments</h1>
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2">User</th>
              <th>Plan</th>
              <th>Method</th>
              <th>Status</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="py-2">{p.user.phone}</td>
                <td>{p.plan.name}</td>
                <td>{p.method}</td>
                <td>{p.status}</td>
                <td>{formatBdt(p.amountBdt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

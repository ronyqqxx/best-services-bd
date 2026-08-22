import { redirect } from "next/navigation";
import { AdminNav, Panel } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminUsers() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login?next=/admin/users");
  }
  const users = await prisma.user.findMany({
    include: { plan: true, _count: { select: { listings: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <AdminNav />
      <div className="flex-1">
        <h1 className="display text-4xl">Users</h1>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2">Phone</th>
                <th>Name</th>
                <th>Role</th>
                <th>Plan</th>
                <th>Listings</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="py-2">{u.phone}</td>
                  <td>{u.name || u.businessName}</td>
                  <td>{u.role}</td>
                  <td>{u.plan?.name}</td>
                  <td>{u._count.listings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Panel>
          <p className="text-sm text-muted">
            Role and plan changes are available via <code>PATCH /api/admin/users</code>.
          </p>
        </Panel>
      </div>
    </main>
  );
}

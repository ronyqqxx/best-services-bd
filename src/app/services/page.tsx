import { ServiceCard } from "@/components/ServiceCard";
import { DIVISIONS } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; division?: string }>;
}) {
  const sp = await searchParams;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  const listings = await prisma.listing.findMany({
    where: {
      status: "PUBLISHED",
      ...(sp.category ? { category: { slug: sp.category } } : {}),
      ...(sp.division ? { division: sp.division } : {}),
      ...(sp.q
        ? {
            OR: [
              { title: { contains: sp.q } },
              { description: { contains: sp.q } },
              { district: { contains: sp.q } },
            ],
          }
        : {}),
    },
    include: { category: true },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="display text-4xl">Browse services</h1>
      <form className="mt-6 grid gap-3 rounded-2xl border border-line bg-card p-4 md:grid-cols-4">
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Search AC, tutor, shifting…"
          className="rounded-xl border border-line px-3 py-2"
        />
        <select name="category" defaultValue={sp.category ?? ""} className="rounded-xl border border-line px-3 py-2">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="division" defaultValue={sp.division ?? ""} className="rounded-xl border border-line px-3 py-2">
          <option value="">All divisions</option>
          {DIVISIONS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button className="rounded-xl bg-green px-4 py-2 text-white">Filter</button>
      </form>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {listings.map((listing) => (
          <ServiceCard key={listing.id} listing={listing} />
        ))}
        {!listings.length && <p className="text-muted">No published services match those filters.</p>}
      </div>
    </main>
  );
}

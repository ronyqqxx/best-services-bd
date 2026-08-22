import Link from "next/link";
import { notFound } from "next/navigation";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await prisma.listing.findUnique({
    where: { slug },
    include: { category: true, owner: true },
  });
  if (!listing || listing.status !== "PUBLISHED") notFound();
  await prisma.listing.update({ where: { id: listing.id }, data: { views: { increment: 1 } } });
  const tags = JSON.parse(listing.tagsJson) as string[];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/services" className="text-sm text-green">
        ← All services
      </Link>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="chip">
          {listing.category.icon} {listing.category.name}
        </span>
        {listing.featured && <span className="chip">Featured</span>}
      </div>
      <h1 className="display mt-3 text-4xl">{listing.title}</h1>
      <p className="mt-2 text-muted">
        {listing.district}, {listing.division} · {listing.owner.businessName || listing.owner.name}
      </p>
      {listing.priceFrom != null && (
        <p className="mt-4 text-2xl font-semibold text-green">
          {formatBdt(listing.priceFrom)}{" "}
          <span className="text-base font-normal text-muted">/ {listing.priceUnit}</span>
        </p>
      )}
      <p className="mt-6 whitespace-pre-wrap leading-relaxed">{listing.description}</p>
      {!!tags.length && (
        <div className="mt-4 flex flex-wrap gap-2">
          {tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
      )}
      <div className="mt-8 rounded-2xl border border-line bg-card p-5">
        <h2 className="display text-2xl">Contact provider</h2>
        <p className="mt-2 text-sm text-muted">{listing.owner.bio}</p>
        <p className="mt-3 font-medium">{listing.phone || listing.owner.phone}</p>
      </div>
    </main>
  );
}

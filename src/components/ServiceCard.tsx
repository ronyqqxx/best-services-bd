import Link from "next/link";
import { formatBdt } from "@/lib/bd";

export function ServiceCard({
  listing,
}: {
  listing: {
    slug: string;
    title: string;
    description: string;
    priceFrom: number | null;
    priceUnit: string | null;
    district: string;
    division: string;
    featured: boolean;
    category: { name: string; icon: string };
  };
}) {
  return (
    <Link
      href={`/services/${listing.slug}`}
      className="group flex flex-col rounded-2xl border border-line bg-card p-5 shadow-[0_8px_30px_rgba(28,25,20,0.04)] transition hover:-translate-y-0.5 hover:border-green/40"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="chip">
          {listing.category.icon} {listing.category.name}
        </span>
        {listing.featured && (
          <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold text-amber-800">
            Featured
          </span>
        )}
      </div>
      <h3 className="display text-xl leading-snug group-hover:text-green">{listing.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted">{listing.description}</p>
      <div className="mt-4 flex items-end justify-between text-sm">
        <span className="text-muted">
          {listing.district}, {listing.division}
        </span>
        {listing.priceFrom != null && (
          <span className="font-semibold text-green">
            {formatBdt(listing.priceFrom)}
            <span className="font-normal text-muted"> / {listing.priceUnit}</span>
          </span>
        )}
      </div>
    </Link>
  );
}

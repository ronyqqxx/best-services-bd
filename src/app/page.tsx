import Link from "next/link";
import { ServiceCard } from "@/components/ServiceCard";
import { formatBdt } from "@/lib/bd";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, featured, plans] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.listing.findMany({
      where: { status: "PUBLISHED" },
      include: { category: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 6,
    }),
    prisma.plan.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <main>
      <section className="hero-grid border-b border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-green">
              Bangladesh service marketplace
            </p>
            <h1 className="display mt-3 text-5xl leading-[1.05] md:text-6xl">
              Hire the best local help — or list your trade in minutes.
            </h1>
            <p className="mt-4 max-w-lg text-muted">
              Phone OTP login, AI-assisted PDF catalog OCR, bulk publish, and plans that scale from a
              single technician to a nationwide agency.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/services" className="rounded-full bg-green px-5 py-3 text-white hover:bg-green-dark">
                Browse services
              </Link>
              <Link href="/login" className="rounded-full border border-line bg-white px-5 py-3">
                Publish with OTP
              </Link>
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-card p-6 shadow-xl">
            <p className="text-sm text-muted">This month on the platform</p>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <Stat label="Categories" value={String(categories.length)} />
              <Stat label="Live listings" value={String(featured.length)} />
              <Stat label="Plans" value={String(plans.length)} />
              <Stat label="Demo OTP" value="123456" />
            </dl>
            <p className="mt-4 text-xs text-muted">
              Admin 01700000000 · Provider 01800000000 · same demo OTP in development.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="display text-3xl">Categories</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/services?category=${c.slug}`}
              className="rounded-2xl border border-line bg-card p-4 hover:border-green/40"
            >
              <div className="text-2xl">{c.icon}</div>
              <div className="mt-2 font-medium">{c.name}</div>
              <div className="text-xs text-muted">{c.nameBn}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="flex items-end justify-between">
          <h2 className="display text-3xl">Featured services</h2>
          <Link href="/services" className="text-sm text-green">
            View all
          </Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {featured.map((listing) => (
            <ServiceCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-[#efe6d4]/60">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="display text-3xl">Simple pricing in BDT</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 ${plan.highlight ? "border-green bg-card shadow-lg" : "border-line bg-card"}`}
              >
                <div className="text-sm text-muted">{plan.name}</div>
                <div className="display mt-1 text-3xl">
                  {plan.priceBdt === 0 ? "Free" : formatBdt(plan.priceBdt)}
                  {plan.priceBdt > 0 && <span className="text-base font-sans text-muted">/mo</span>}
                </div>
                <ul className="mt-3 space-y-1 text-sm text-muted">
                  {(JSON.parse(plan.featuresJson) as string[]).map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link href="/pricing" className="mt-6 inline-block text-sm font-medium text-green">
            Compare plans and pay →
          </Link>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#f4efe4] p-4">
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="display mt-1 text-2xl">{value}</dd>
    </div>
  );
}

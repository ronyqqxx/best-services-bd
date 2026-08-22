import Link from "next/link";
import { redirect } from "next/navigation";
import { DashNav, Panel, btnClass, btnGhost } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ListingActions } from "./actions";

export const dynamic = "force-dynamic";

export default async function ListingsPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login?next=/dashboard/listings");
  }
  const listings = await prisma.listing.findMany({
    where: { ownerId: user.id },
    include: { category: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={user.role} />
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <h1 className="display text-4xl">Listings</h1>
          <Link href="/dashboard/listings/new" className={btnClass}>
            New listing
          </Link>
        </div>
        <div className="mt-6 space-y-3">
          {listings.map((l) => (
            <Panel key={l.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-medium">{l.title}</h2>
                  <p className="text-sm text-muted">
                    {l.category.name} · {l.status} {l.featured ? "· Featured" : ""}
                  </p>
                </div>
                <ListingActions id={l.id} status={l.status} />
              </div>
            </Panel>
          ))}
          {!listings.length && (
            <p className="text-muted">
              No listings yet. Create one or{" "}
              <Link href="/dashboard/ocr" className="text-green">
                OCR a catalog PDF
              </Link>
              .
            </p>
          )}
        </div>
        <Link href="/dashboard/bulk" className={`${btnGhost} mt-4`}>
          Bulk publish
        </Link>
      </div>
    </main>
  );
}

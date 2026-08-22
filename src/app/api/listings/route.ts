import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { canUseQuota, effectiveLimits, isPlanActive } from "@/lib/plans";
import { uniqueListingSlug } from "@/lib/slug";

export const runtime = "nodejs";

const listingSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(4000),
  categorySlug: z.string().min(1),
  priceFrom: z.number().int().nonnegative().optional().nullable(),
  priceUnit: z.string().max(40).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  district: z.string().min(2),
  division: z.string().min(2),
  tags: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  status: z.enum(["DRAFT", "PENDING", "PUBLISHED"]).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const listings = await prisma.listing.findMany({
      where: { ownerId: user.id },
      include: { category: true },
      orderBy: { updatedAt: "desc" },
    });
    return json({ listings });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = listingSchema.parse(await readJson(req));
    const category = await prisma.category.findUnique({ where: { slug: body.categorySlug } });
    if (!category) return json({ error: "Unknown category" }, 400);

    const plan = effectiveLimits(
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
    const paidOk = plan.slug === "free" || isPlanActive(user.planExpiresAt);
    if (!paidOk) return json({ error: "Your plan has expired. Renew to publish." }, 402);

    const live = await prisma.listing.count({
      where: { ownerId: user.id, status: { in: ["DRAFT", "PENDING", "PUBLISHED"] } },
    });
    if (!canUseQuota(live, plan.listingLimit)) {
      return json({ error: "Listing quota reached. Upgrade your plan." }, 402);
    }

    let featured = Boolean(body.featured);
    if (featured) {
      const featuredCount = await prisma.listing.count({
        where: { ownerId: user.id, featured: true },
      });
      if (!canUseQuota(featuredCount, plan.featuredLimit)) featured = false;
    }

    const status = body.status ?? "PENDING";
    const listing = await prisma.listing.create({
      data: {
        slug: await uniqueListingSlug(body.title),
        title: body.title,
        description: body.description,
        categoryId: category.id,
        priceFrom: body.priceFrom ?? null,
        priceUnit: body.priceUnit ?? "service",
        phone: body.phone ?? user.phone,
        district: body.district,
        division: body.division,
        tagsJson: JSON.stringify(body.tags ?? []),
        featured,
        status: user.role === "ADMIN" ? status : status === "PUBLISHED" ? "PENDING" : status,
        ownerId: user.id,
      },
    });
    return json({ listing }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) return json({ error: err.issues[0]?.message ?? "Invalid listing" }, 400);
    return errorResponse(err);
  }
}

import { requireUser } from "@/lib/auth";
import { errorResponse, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { effectiveLimits, isPlanActive } from "@/lib/plans";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const listingCount = await prisma.listing.count({
      where: { ownerId: user.id, status: { in: ["DRAFT", "PENDING", "PUBLISHED"] } },
    });
    const featuredCount = await prisma.listing.count({
      where: { ownerId: user.id, featured: true, status: "PUBLISHED" },
    });
    const plan = user.plan
      ? {
          slug: user.plan.slug,
          name: user.plan.name,
          listingLimit: user.plan.listingLimit,
          featuredLimit: user.plan.featuredLimit,
          bulkLimit: user.plan.bulkLimit,
          ocrPageLimit: user.plan.ocrPageLimit,
          canBulkPublish: user.plan.canBulkPublish,
          canOcr: user.plan.canOcr,
          priceBdt: user.plan.priceBdt,
          features: JSON.parse(user.plan.featuresJson) as string[],
        }
      : null;
    return json({
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        role: user.role,
        businessName: user.businessName,
        district: user.district,
        division: user.division,
        bio: user.bio,
        planExpiresAt: user.planExpiresAt,
        planActive: isPlanActive(user.planExpiresAt) || plan?.slug === "free",
      },
      plan,
      limits: effectiveLimits(plan),
      usage: { listings: listingCount, featured: featuredCount },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

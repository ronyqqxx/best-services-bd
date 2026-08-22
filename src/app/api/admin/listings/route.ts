import { requireAdmin } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const listings = await prisma.listing.findMany({
      include: { owner: true, category: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
    });
    return json({ listings });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await readJson<{ id?: string; status?: string; featured?: boolean }>(req);
    if (!body.id) return json({ error: "id required" }, 400);
    const listing = await prisma.listing.update({
      where: { id: body.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(typeof body.featured === "boolean" ? { featured: body.featured } : {}),
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LISTING_MODERATE",
        entity: "Listing",
        entityId: listing.id,
        metaJson: JSON.stringify({ status: listing.status, featured: listing.featured }),
      },
    });
    return json({ listing });
  } catch (err) {
    return errorResponse(err);
  }
}

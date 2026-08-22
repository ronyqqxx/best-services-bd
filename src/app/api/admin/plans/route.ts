import { requireAdmin } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
    return json({
      plans: plans.map((p) => ({ ...p, features: JSON.parse(p.featuresJson) as string[] })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await readJson<{
      id?: string;
      priceBdt?: number;
      listingLimit?: number;
      featuredLimit?: number;
      bulkLimit?: number;
      ocrPageLimit?: number;
    }>(req);
    if (!body.id) return json({ error: "id required" }, 400);
    const plan = await prisma.plan.update({
      where: { id: body.id },
      data: {
        priceBdt: body.priceBdt,
        listingLimit: body.listingLimit,
        featuredLimit: body.featuredLimit,
        bulkLimit: body.bulkLimit,
        ocrPageLimit: body.ocrPageLimit,
      },
    });
    return json({ plan });
  } catch (err) {
    return errorResponse(err);
  }
}

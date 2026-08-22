import { errorResponse, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const [categories, plans] = await Promise.all([
      prisma.category.findMany({ orderBy: { name: "asc" } }),
      prisma.plan.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
    return json({
      categories,
      plans: plans.map((p) => ({
        ...p,
        features: JSON.parse(p.featuresJson) as string[],
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

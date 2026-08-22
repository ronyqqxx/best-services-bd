import { requireAdmin } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const users = await prisma.user.findMany({
      include: { plan: true, _count: { select: { listings: true } } },
      orderBy: { createdAt: "desc" },
    });
    return json({ users });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await readJson<{ userId?: string; role?: string; planSlug?: string | null }>(req);
    if (!body.userId) return json({ error: "userId required" }, 400);
    const data: { role?: string; planId?: string | null } = {};
    if (body.role && ["USER", "PROVIDER", "ADMIN"].includes(body.role)) data.role = body.role;
    if (body.planSlug) {
      const plan = await prisma.plan.findUnique({ where: { slug: body.planSlug } });
      if (plan) data.planId = plan.id;
    }
    const user = await prisma.user.update({ where: { id: body.userId }, data });
    return json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}

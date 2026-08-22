import { requireAdmin } from "@/lib/auth";
import { errorResponse, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const payments = await prisma.payment.findMany({
      include: { user: true, plan: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return json({ payments });
  } catch (err) {
    return errorResponse(err);
  }
}

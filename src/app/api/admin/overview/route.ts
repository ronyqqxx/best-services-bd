import { requireAdmin } from "@/lib/auth";
import { errorResponse, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const [users, listings, payments, ocrJobs, pending] = await Promise.all([
      prisma.user.count(),
      prisma.listing.count(),
      prisma.payment.aggregate({ _sum: { amountBdt: true }, where: { status: "PAID" } }),
      prisma.ocrJob.count(),
      prisma.listing.count({ where: { status: "PENDING" } }),
    ]);
    const recentPayments = await prisma.payment.findMany({
      include: { user: true, plan: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    });
    const recentListings = await prisma.listing.findMany({
      include: { owner: true, category: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    });
    return json({
      stats: {
        users,
        listings,
        pending,
        ocrJobs,
        revenueBdt: payments._sum.amountBdt ?? 0,
      },
      recentPayments,
      recentListings,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

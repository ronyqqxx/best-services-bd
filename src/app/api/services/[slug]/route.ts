import { errorResponse, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { serializeListing } from "@/lib/serialize";

export const runtime = "nodejs";

export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const listing = await prisma.listing.findUnique({
      where: { slug },
      include: {
        category: true,
        owner: { select: { id: true, name: true, businessName: true, phone: true, bio: true } },
      },
    });
    if (!listing || listing.status !== "PUBLISHED") return json({ error: "Not found" }, 404);
    await prisma.listing.update({ where: { id: listing.id }, data: { views: { increment: 1 } } });
    return json({ listing: serializeListing({ ...listing, views: listing.views + 1 }) });
  } catch (err) {
    return errorResponse(err);
  }
}

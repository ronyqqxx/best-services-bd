import { errorResponse, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { serializeListing } from "@/lib/serialize";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const category = searchParams.get("category");
    const division = searchParams.get("division");
    const district = searchParams.get("district");
    const featured = searchParams.get("featured") === "1";

    const listings = await prisma.listing.findMany({
      where: {
        status: "PUBLISHED",
        ...(featured ? { featured: true } : {}),
        ...(category ? { category: { slug: category } } : {}),
        ...(division ? { division } : {}),
        ...(district ? { district } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { description: { contains: q } },
                { district: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        owner: { select: { id: true, name: true, businessName: true, phone: true } },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 60,
    });

    return json({
      listings: listings.map(serializeListing),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

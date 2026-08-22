import { requireUser } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { DIVISIONS } from "@/lib/bd";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson<{
      name?: string;
      email?: string;
      businessName?: string;
      bio?: string;
      district?: string;
      division?: string;
    }>(req);
    const division = body.division && (DIVISIONS as readonly string[]).includes(body.division) ? body.division : user.division;
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: body.name?.trim() ?? user.name,
        email: body.email?.trim() ?? user.email,
        businessName: body.businessName?.trim() ?? user.businessName,
        bio: body.bio?.trim() ?? user.bio,
        district: body.district?.trim() ?? user.district,
        division,
      },
    });
    return json({ ok: true, user: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

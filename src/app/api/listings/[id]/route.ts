import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const patchSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  description: z.string().min(10).max(4000).optional(),
  priceFrom: z.number().int().nonnegative().nullable().optional(),
  priceUnit: z.string().max(40).nullable().optional(),
  district: z.string().min(2).optional(),
  division: z.string().min(2).optional(),
  status: z.enum(["DRAFT", "PENDING", "PUBLISHED", "ARCHIVED"]).optional(),
  featured: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing || (listing.ownerId !== user.id && user.role !== "ADMIN")) {
      return json({ error: "Not found" }, 404);
    }
    const body = patchSchema.parse(await readJson(req));
    const status =
      body.status && user.role !== "ADMIN" && body.status === "PUBLISHED" ? "PENDING" : body.status;
    const updated = await prisma.listing.update({
      where: { id },
      data: { ...body, status },
    });
    return json({ listing: updated });
  } catch (err) {
    if (err instanceof z.ZodError) return json({ error: err.issues[0]?.message ?? "Invalid" }, 400);
    return errorResponse(err);
  }
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing || (listing.ownerId !== user.id && user.role !== "ADMIN")) {
      return json({ error: "Not found" }, 404);
    }
    await prisma.listing.delete({ where: { id } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

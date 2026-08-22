import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { requireUser } from "@/lib/auth";
import { extractDocumentText } from "@/lib/extract";
import { errorResponse, json } from "@/lib/http";
import { parseListingsFromText } from "@/lib/ocr";
import { canUseQuota, effectiveLimits, isPlanActive } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const jobs = await prisma.ocrJob.findMany({
      where: user.role === "ADMIN" ? {} : { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return json({
      jobs: jobs.map((j) => ({
        ...j,
        parsed: JSON.parse(j.parsedJson) as unknown[],
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const plan = effectiveLimits(
      user.plan
        ? {
            slug: user.plan.slug,
            listingLimit: user.plan.listingLimit,
            featuredLimit: user.plan.featuredLimit,
            bulkLimit: user.plan.bulkLimit,
            ocrPageLimit: user.plan.ocrPageLimit,
            canBulkPublish: user.plan.canBulkPublish,
            canOcr: user.plan.canOcr,
          }
        : null,
    );
    if (!plan.canOcr) return json({ error: "OCR is not included in your plan" }, 402);
    if (plan.slug !== "free" && !isPlanActive(user.planExpiresAt)) {
      return json({ error: "Plan expired" }, 402);
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Attach a PDF or text catalog" }, 400);

    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const usedPages = await prisma.ocrJob.aggregate({
      where: { userId: user.id, createdAt: { gte: start }, status: "COMPLETED" },
      _sum: { pageCount: true },
    });
    const used = usedPages._sum.pageCount ?? 0;

    const uploads = path.join(process.cwd(), "uploads", "ocr");
    await mkdir(uploads, { recursive: true });
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = path.join(uploads, `${Date.now()}-${safeName}`);
    const buf = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buf);

    const job = await prisma.ocrJob.create({
      data: {
        userId: user.id,
        filename: file.name,
        filePath,
        status: "PROCESSING",
      },
    });

    try {
      const extracted = await extractDocumentText(filePath, file.type || "", file.name);
      if (!canUseQuota(used, plan.ocrPageLimit, extracted.pages)) {
        await prisma.ocrJob.update({
          where: { id: job.id },
          data: { status: "FAILED", error: "OCR page quota exceeded", pageCount: extracted.pages },
        });
        return json({ error: "OCR page quota exceeded for this billing period" }, 402);
      }
      const parsed = parseListingsFromText(extracted.text);
      const updated = await prisma.ocrJob.update({
        where: { id: job.id },
        data: {
          status: "COMPLETED",
          pageCount: extracted.pages,
          extractedText: extracted.text.slice(0, 100_000),
          parsedJson: JSON.stringify(parsed),
          completedAt: new Date(),
        },
      });
      return json({ job: { ...updated, parsed } });
    } catch (err) {
      const message = err instanceof Error ? err.message : "OCR failed";
      await prisma.ocrJob.update({
        where: { id: job.id },
        data: { status: "FAILED", error: message },
      });
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}

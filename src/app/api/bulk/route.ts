import { requireUser } from "@/lib/auth";
import { csvRowsToDrafts, parseCsv, validateDraft } from "@/lib/bulk";
import { errorResponse, json, readJson } from "@/lib/http";
import type { ParsedListingDraft } from "@/lib/ocr";
import { canUseQuota, effectiveLimits, isPlanActive } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { uniqueListingSlug } from "@/lib/slug";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const jobs = await prisma.bulkJob.findMany({
      where: user.role === "ADMIN" ? {} : { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return json({
      jobs: jobs.map((j) => ({ ...j, log: JSON.parse(j.logJson) as unknown[] })),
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
    if (!plan.canBulkPublish) {
      return json({ error: "Bulk publish requires Basic plan or higher" }, 402);
    }
    if (plan.slug !== "free" && !isPlanActive(user.planExpiresAt)) {
      return json({ error: "Plan expired" }, 402);
    }

    const body = await readJson<{
      source?: "csv" | "ocr" | "json";
      csv?: string;
      ocrJobId?: string;
      drafts?: ParsedListingDraft[];
      publish?: boolean;
    }>(req);

    let drafts: ParsedListingDraft[] = body.drafts ?? [];
    let source = body.source ?? "json";

    if (body.csv) {
      source = "csv";
      const { drafts: fromCsv, errors } = csvRowsToDrafts(parseCsv(body.csv));
      if (errors.length && !fromCsv.length) {
        return json({ error: "CSV has no valid rows", errors }, 400);
      }
      drafts = fromCsv;
    } else if (body.ocrJobId) {
      source = "ocr";
      const job = await prisma.ocrJob.findUnique({ where: { id: body.ocrJobId } });
      if (!job || (job.userId !== user.id && user.role !== "ADMIN")) {
        return json({ error: "OCR job not found" }, 404);
      }
      drafts = JSON.parse(job.parsedJson) as ParsedListingDraft[];
    }

    if (!drafts.length) return json({ error: "No listings to publish" }, 400);
    if (!canUseQuota(0, plan.bulkLimit, drafts.length)) {
      return json({ error: `Bulk limit is ${plan.bulkLimit} rows per job` }, 402);
    }

    const live = await prisma.listing.count({
      where: { ownerId: user.id, status: { in: ["DRAFT", "PENDING", "PUBLISHED"] } },
    });
    if (!canUseQuota(live, plan.listingLimit, drafts.length)) {
      return json({ error: "This bulk job would exceed your listing quota" }, 402);
    }

    const categories = await prisma.category.findMany();
    const fallback = categories[0];
    const publish = Boolean(body.publish);
    const status = user.role === "ADMIN" && publish ? "PUBLISHED" : publish ? "PENDING" : "DRAFT";

    const log: { title: string; ok: boolean; error?: string; id?: string }[] = [];
    let published = 0;
    let failed = 0;

    const bulk = await prisma.bulkJob.create({
      data: { userId: user.id, source, status: "PROCESSING", total: drafts.length },
    });

    for (const draft of drafts) {
      const invalid = validateDraft(draft);
      if (invalid) {
        failed += 1;
        log.push({ title: draft.title || "(untitled)", ok: false, error: invalid });
        continue;
      }
      const category =
        categories.find((c) => c.slug === draft.categorySlug) ||
        categories.find((c) => c.name.toLowerCase() === (draft.categorySlug || "").toLowerCase()) ||
        fallback;
      try {
        const listing = await prisma.listing.create({
          data: {
            slug: await uniqueListingSlug(draft.title),
            title: draft.title,
            description: draft.description,
            categoryId: category.id,
            priceFrom: draft.priceFrom ?? null,
            priceUnit: draft.priceUnit ?? "service",
            phone: draft.phone ?? user.phone,
            district: draft.district || user.district || "Dhaka",
            division: draft.division || user.division || "Dhaka",
            tagsJson: JSON.stringify(draft.tags ?? []),
            status,
            ownerId: user.id,
            ocrJobId: body.ocrJobId ?? null,
          },
        });
        published += 1;
        log.push({ title: draft.title, ok: true, id: listing.id });
      } catch (err) {
        failed += 1;
        log.push({
          title: draft.title,
          ok: false,
          error: err instanceof Error ? err.message : "Create failed",
        });
      }
    }

    const updated = await prisma.bulkJob.update({
      where: { id: bulk.id },
      data: {
        status: "COMPLETED",
        published,
        failed,
        logJson: JSON.stringify(log),
        completedAt: new Date(),
      },
    });

    return json({ job: { ...updated, log } });
  } catch (err) {
    return errorResponse(err);
  }
}

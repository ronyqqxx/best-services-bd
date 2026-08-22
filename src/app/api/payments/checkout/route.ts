import { requireUser } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { mockGatewayRef } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const payments = await prisma.payment.findMany({
      where: { userId: user.id },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return json({ payments });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson<{ planSlug?: string; method?: string; months?: number }>(req);
    const plan = await prisma.plan.findUnique({ where: { slug: body.planSlug } });
    if (!plan || plan.priceBdt <= 0) return json({ error: "Select a paid plan" }, 400);
    const months = body.months === 12 ? 12 : 1;
    const method = ["BKASH", "NAGAD", "SSLCOMMERZ", "MOCK"].includes(body.method ?? "")
      ? (body.method as string)
      : "MOCK";
    const amount = plan.priceBdt * months - (months === 12 ? plan.priceBdt * 2 : 0);

    const payment = await prisma.payment.create({
      data: {
        userId: user.id,
        planId: plan.id,
        amountBdt: amount,
        method,
        status: "PENDING",
        months,
        providerRef: mockGatewayRef(method),
      },
    });

    return json({
      payment,
      checkout: {
        instructions:
          method === "MOCK"
            ? "Demo checkout — confirm to activate instantly."
            : `Pay ৳${amount} via ${method} using reference ${payment.providerRef}, then confirm.`,
        sandbox: true,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

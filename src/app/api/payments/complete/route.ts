import { requireUser } from "@/lib/auth";
import { errorResponse, json, readJson } from "@/lib/http";
import { completePayment } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson<{ paymentId?: string; providerRef?: string }>(req);
    const payment = await prisma.payment.findUnique({ where: { id: body.paymentId } });
    if (!payment || (payment.userId !== user.id && user.role !== "ADMIN")) {
      return json({ error: "Payment not found" }, 404);
    }
    const updated = await completePayment(payment.id, body.providerRef || payment.providerRef || "manual");
    return json({ payment: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

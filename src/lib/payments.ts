import { prisma } from "./prisma";
import { isPlanActive } from "./plans";

export const PAYMENT_METHODS = [
  { id: "BKASH", label: "bKash", hint: "Send to merchant wallet, then confirm" },
  { id: "NAGAD", label: "Nagad", hint: "Mobile wallet checkout" },
  { id: "SSLCOMMERZ", label: "Card / SSLCommerz", hint: "Visa, Mastercard, local cards" },
  { id: "MOCK", label: "Demo pay", hint: "Instant success for local development" },
] as const;

export async function completePayment(paymentId: string, providerRef: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { plan: true, user: true },
  });
  if (!payment) throw Object.assign(new Error("Payment not found"), { status: 404 });
  if (payment.status === "PAID") return payment;

  const now = new Date();
  const base =
    isPlanActive(payment.user.planExpiresAt, now) && payment.user.planExpiresAt
      ? payment.user.planExpiresAt
      : now;
  const expires = new Date(base);
  expires.setMonth(expires.getMonth() + payment.months);

  const updated = await prisma.$transaction([
    prisma.payment.update({
      where: { id: paymentId },
      data: { status: "PAID", providerRef, paidAt: now },
    }),
    prisma.user.update({
      where: { id: payment.userId },
      data: { planId: payment.planId, planExpiresAt: expires },
    }),
    prisma.auditLog.create({
      data: {
        actorId: payment.userId,
        action: "PAYMENT_PAID",
        entity: "Payment",
        entityId: paymentId,
        metaJson: JSON.stringify({ plan: payment.plan.slug, months: payment.months }),
      },
    }),
  ]);

  return updated[0];
}

export function mockGatewayRef(method: string) {
  return `${method}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

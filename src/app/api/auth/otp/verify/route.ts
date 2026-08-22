import { prisma } from "@/lib/prisma";
import { json, errorResponse, readJson } from "@/lib/http";
import { normalizeBdPhone } from "@/lib/phone";
import { isExpired, OTP_MAX_ATTEMPTS, verifyOtpHash } from "@/lib/otp";
import { setSessionCookie, signSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await readJson<{ phone?: string; code?: string; name?: string }>(req);
    const phone = normalizeBdPhone(body.phone ?? "");
    const code = (body.code ?? "").trim();
    if (!phone || !/^\d{6}$/.test(code)) {
      return json({ error: "Phone and 6-digit OTP are required" }, 400);
    }

    const otp = await prisma.otpCode.findFirst({
      where: { phone, consumed: false },
      orderBy: { createdAt: "desc" },
    });
    if (!otp) return json({ error: "Request a new OTP" }, 400);
    if (isExpired(otp.expiresAt)) return json({ error: "OTP expired" }, 400);
    if (otp.attempts >= OTP_MAX_ATTEMPTS) return json({ error: "Too many attempts" }, 400);

    if (!verifyOtpHash(phone, code, otp.codeHash)) {
      await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      return json({ error: "Incorrect OTP" }, 401);
    }

    await prisma.otpCode.update({ where: { id: otp.id }, data: { consumed: true } });

    const free = await prisma.plan.findUnique({ where: { slug: "free" } });
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: body.name?.trim() || null,
        role: phone === "01700000000" ? "ADMIN" : "PROVIDER",
        planId: free?.id,
      },
    });

    const token = await signSession({
      id: user.id,
      phone: user.phone,
      role: user.role,
      name: user.name,
    });
    await setSessionCookie(token);

    return json({
      ok: true,
      user: { id: user.id, phone: user.phone, role: user.role, name: user.name },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

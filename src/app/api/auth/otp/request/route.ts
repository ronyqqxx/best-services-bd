import { prisma } from "@/lib/prisma";
import { json, errorResponse, readJson } from "@/lib/http";
import { normalizeBdPhone } from "@/lib/phone";
import { generateOtp, hashOtp, OTP_TTL_MS } from "@/lib/otp";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await readJson<{ phone?: string }>(req);
    const phone = normalizeBdPhone(body.phone ?? "");
    if (!phone) return json({ error: "Enter a valid Bangladesh mobile number" }, 400);

    const recent = await prisma.otpCode.count({
      where: { phone, createdAt: { gte: new Date(Date.now() - 60_000) } },
    });
    if (recent >= 3) return json({ error: "Too many OTP requests. Wait a minute." }, 429);

    const code = generateOtp();
    await prisma.otpCode.create({
      data: {
        phone,
        codeHash: hashOtp(phone, code),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
    });

    const demo = process.env.NODE_ENV !== "production" || Boolean(process.env.DEMO_OTP);
    return json({
      ok: true,
      phone,
      ttlSeconds: OTP_TTL_MS / 1000,
      demoOtp: demo ? code : undefined,
      message: demo
        ? "Demo mode: use the code shown below (SMS gateway not configured)."
        : "OTP sent to your mobile.",
    });
  } catch (err) {
    return errorResponse(err);
  }
}

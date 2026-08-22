import { createHash, randomInt, timingSafeEqual } from "crypto";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export function generateOtp(): string {
  if (process.env.DEMO_OTP) return process.env.DEMO_OTP;
  return String(randomInt(100000, 1000000));
}

export function hashOtp(phone: string, code: string) {
  return createHash("sha256")
    .update(`${phone}:${code}:${process.env.AUTH_SECRET ?? "dev"}`)
    .digest("hex");
}

export function verifyOtpHash(phone: string, code: string, expectedHash: string) {
  const actual = hashOtp(phone, code);
  const a = Buffer.from(actual);
  const b = Buffer.from(expectedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isExpired(expiresAt: Date, now = new Date()) {
  return now.getTime() > expiresAt.getTime();
}

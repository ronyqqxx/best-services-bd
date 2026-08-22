import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const COOKIE = "bsbd_session";
const TTL = "7d";

export type SessionUser = {
  id: string;
  phone: string;
  role: string;
  name: string | null;
};

function secret() {
  return new TextEncoder().encode(process.env.AUTH_SECRET ?? "dev-secret-best-services-bd");
}

export async function signSession(user: SessionUser) {
  return new SignJWT({ phone: user.phone, role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(TTL)
    .sign(secret());
}

export async function readSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      phone: String(payload.phone ?? ""),
      role: String(payload.role ?? "PROVIDER"),
      name: payload.name ? String(payload.name) : null,
    };
  } catch {
    return null;
  }
}

export async function requireUser() {
  const session = await readSession();
  if (!session) throw Object.assign(new Error("Unauthorized"), { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    include: { plan: true },
  });
  if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401 });
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return user;
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

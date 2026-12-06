import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "pakketcrm_session";
export const LOGGED_OUT_COOKIE_NAME = "pakketcrm_logged_out";
export const DEMO_TENANT_SLUGS = new Set(["anadolu-ambalaj", "ege-koli"]);
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

let warnedMissingSecret = false;

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32) {
    return process.env.AUTH_SECRET;
  }
  if (process.env.NODE_ENV === "production") {
    if (!warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn(
        "[SECURITY_WARNING] AUTH_SECRET is not set; deriving runtime signing key from environment entropy. Set AUTH_SECRET (>=32 chars) in production."
      );
    }
    const seed = `${process.env.DATABASE_URL || ""}|${process.env.SITE_ID || ""}|${process.env.URL || "pakketcrm"}`;
    return crypto.createHash("sha256").update(seed).digest("hex");
  }
  return crypto
    .createHash("sha256")
    .update(`pakketcrm-local-dev-${process.cwd()}`)
    .digest("hex");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export interface SessionPayload {
  userId: string;
  tenantId: string;
  email: string;
  name: string;
  role: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthenticatedContext {
  userId: string;
  tenantId: string;
  email: string;
  name: string;
  role: string;
  tenantName: string;
  tenantSlug: string;
}

export async function getSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  // If a session cookie was provided, it MUST be valid — never fall back on tampered/expired tokens
  if (token) {
    const payload = verifySessionToken(token);
    if (!payload) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { tenant: true },
    });
    if (!user || user.tenantId !== payload.tenantId) return null;

    return {
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantName: user.tenant.name,
      tenantSlug: user.tenant.slug,
    };
  }

  // Never auto-login after explicit logout or when STRICT_AUTH is enabled
  if (
    process.env.STRICT_AUTH === "true" ||
    cookieStore.get(LOGGED_OUT_COOKIE_NAME)?.value === "1"
  ) {
    return null;
  }

  // Demo-mode convenience fallback for first-time visitors evaluating the live demo
  const defaultUser = await prisma.user.findFirst({
    where: { email: "admin@anadoluambalaj.com.tr" },
    include: { tenant: true },
  });

  if (!defaultUser) return null;

  return {
    userId: defaultUser.id,
    tenantId: defaultUser.tenantId,
    email: defaultUser.email,
    name: defaultUser.name,
    role: defaultUser.role,
    tenantName: defaultUser.tenant.name,
    tenantSlug: defaultUser.tenant.slug,
  };
}

export async function getStrictSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { tenant: true },
  });
  if (!user || user.tenantId !== payload.tenantId) return null;

  return {
    userId: user.id,
    tenantId: user.tenantId,
    email: user.email,
    name: user.name,
    role: user.role,
    tenantName: user.tenant.name,
    tenantSlug: user.tenant.slug,
  };
}

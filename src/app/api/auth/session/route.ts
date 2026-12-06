import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  DEMO_TENANT_SLUGS,
  getSession,
  LOGGED_OUT_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

const switchTenantSchema = z.object({
  switchTenantSlug: z.string().min(2).max(64),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null, tenants: [] });
    }

    // Prevent tenant enumeration: only return user's own tenant
    // (plus explicit demo tenants only when currently in a demo tenant and STRICT_AUTH is off)
    const allowDemoList =
      process.env.STRICT_AUTH !== "true" && DEMO_TENANT_SLUGS.has(session.tenantSlug);

    const tenants = await prisma.tenant.findMany({
      where: allowDemoList
        ? { slug: { in: Array.from(DEMO_TENANT_SLUGS) } }
        : { id: session.tenantId },
      select: { id: true, name: true, slug: true },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      authenticated: true,
      user: session,
      tenants,
    });
  } catch (error) {
    console.error("[AUTH_SESSION_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Oturum bilgisi alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();

    // Demo tenant switcher — strictly restricted to seeded demo slugs and disabled under STRICT_AUTH
    const switchParsed = switchTenantSchema.safeParse(body);
    if (switchParsed.success) {
      if (process.env.STRICT_AUTH === "true") {
        return NextResponse.json(
          { error: "Firma değiştirme üretim güvenlik modunda kapalıdır" },
          { status: 403 }
        );
      }

      const targetSlug = switchParsed.data.switchTenantSlug.trim().toLowerCase();
      if (!DEMO_TENANT_SLUGS.has(targetSlug)) {
        return NextResponse.json(
          { error: "Yalnızca yetkili demo çalışma alanları arasında geçiş yapılabilir" },
          { status: 403 }
        );
      }

      const tenant = await prisma.tenant.findUnique({
        where: { slug: targetSlug },
        include: { users: { orderBy: { createdAt: "asc" }, take: 1 } },
      });

      if (!tenant || tenant.users.length === 0) {
        return NextResponse.json({ error: "Firma bulunamadı" }, { status: 404 });
      }

      const targetUser = tenant.users[0];
      const token = signSessionToken({
        userId: targetUser.id,
        tenantId: tenant.id,
        email: targetUser.email,
        name: targetUser.name,
        role: targetUser.role,
      });

      const res = NextResponse.json({
        user: {
          userId: targetUser.id,
          tenantId: tenant.id,
          email: targetUser.email,
          name: targetUser.name,
          role: targetUser.role,
          tenantName: tenant.name,
          tenantSlug: tenant.slug,
        },
      });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      res.cookies.set(LOGGED_OUT_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    // Standard email + password login with brute-force rate limiting
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçerli e-posta ve şifre giriniz" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const rate = checkRateLimit(`login:${ip}:${email}`, 10, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla başarısız giriş denemesi. Lütfen birkaç dakika sonra tekrar deneyin." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { tenant: true },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "E-posta veya şifre hatalı" },
        { status: 401 }
      );
    }

    const token = signSessionToken({
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.json({
      user: {
        userId: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantName: user.tenant.name,
        tenantSlug: user.tenant.slug,
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.set(LOGGED_OUT_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch (error) {
    console.error("[AUTH_SESSION_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Giriş işlemi başarısız" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
  res.cookies.set(SESSION_COOKIE_NAME, "", { ...cookieOpts, maxAge: 0 });
  res.cookies.set(LOGGED_OUT_COOKIE_NAME, "1", { ...cookieOpts, maxAge: 60 * 60 * 24 * 7 });
  return res;
}

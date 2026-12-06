import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getSession,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const switchTenantSchema = z.object({
  switchTenantSlug: z.string().min(2),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null, tenants: [] });
    }

    const tenants = await prisma.tenant.findMany({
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
    const body = await req.json();

    // Demo tenant switcher (for verifying multi-tenant isolation)
    const switchParsed = switchTenantSchema.safeParse(body);
    if (switchParsed.success) {
      const tenant = await prisma.tenant.findUnique({
        where: { slug: switchParsed.data.switchTenantSlug },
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
      return res;
    }

    // Standard email + password login
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçerli e-posta ve şifre giriniz" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase().trim() },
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
    return res;
  } catch (error) {
    console.error("[AUTH_SESSION_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Giriş işlemi başarısız" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

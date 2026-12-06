import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  LOGGED_OUT_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, validatePasswordStrength } from "@/lib/security";

const registerSchema = z.object({
  companyName: z.string().min(2, "Firma adı gereklidir").max(120),
  name: z.string().min(2, "Ad Soyad gereklidir").max(100),
  email: z.string().email("Geçerli bir e-posta giriniz"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalıdır").max(100),
  phone: z.string().min(10, "Telefon numarası giriniz").max(25),
});

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 32);
  return `${base || "firma"}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`register:${ip}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla kayıt denemesi. Lütfen daha sonra tekrar deneyin." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form doğrulama hatası", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const pwCheck = validatePasswordStrength(parsed.data.password);
    if (!pwCheck.valid) {
      return NextResponse.json({ error: pwCheck.reason }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut" },
        { status: 409 }
      );
    }

    const { tenant, user } = await prisma.$transaction(async (tx) => {
      const createdTenant = await tx.tenant.create({
        data: {
          name: parsed.data.companyName.trim(),
          slug: toSlug(parsed.data.companyName),
          taxNumber: "0000000000",
          taxOffice: "Belirtilmedi",
          phone: parsed.data.phone,
          email,
          address: "Türkiye",
          plan: "FABRIKA",
          maxUsers: 20,
          subscriptionStatus: "TRIAL",
        },
      });

      const createdUser = await tx.user.create({
        data: {
          tenantId: createdTenant.id,
          email,
          name: parsed.data.name.trim(),
          passwordHash: hashPassword(parsed.data.password),
          role: "ADMIN",
        },
      });

      return { tenant: createdTenant, user: createdUser };
    });

    const token = signSessionToken({
      userId: user.id,
      tenantId: tenant.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.json(
      {
        user: {
          userId: user.id,
          tenantId: tenant.id,
          email: user.email,
          name: user.name,
          role: user.role,
          tenantName: tenant.name,
          tenantSlug: tenant.slug,
        },
      },
      { status: 201 }
    );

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
    console.error("[AUTH_REGISTER]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Kayıt işlemi tamamlanamadı" }, { status: 500 });
  }
}

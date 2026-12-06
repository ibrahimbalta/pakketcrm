import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const updateSettingsSchema = z.object({
  plan: z.enum(["ATOLYE", "FABRIKA", "KURUMSAL"]).optional(),
  integrations: z
    .object({
      accountingProvider: z.enum(["PARASUT", "LOGO", "MIKRO", "BIZIMHESAP"]).optional(),
      accountingEnabled: z.boolean().optional(),
      emailProvider: z.enum(["RESEND", "SMTP"]).optional(),
      emailFrom: z.string().max(120).optional(),
      whatsappEnabled: z.boolean().optional(),
      storageMode: z.enum(["LOCAL", "S3_R2"]).optional(),
    })
    .optional(),
});

const PLAN_LIMITS: Record<string, number> = {
  ATOLYE: 5,
  FABRIKA: 20,
  KURUMSAL: 100,
};

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Ayarlar yalnızca Yönetici rolüne açıktır" }, { status: 403 });
    }

    const [tenant, users, uninvoicedOrders] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: session.tenantId } }),
      prisma.user.findMany({
        where: { tenantId: session.tenantId },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.order.findMany({
        where: {
          tenantId: session.tenantId,
          status: { in: ["SHIPPED", "DELIVERED"] },
        },
        include: { customer: { select: { companyName: true, taxNumber: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    let integrations = {
      accountingProvider: "PARASUT",
      accountingEnabled: true,
      emailProvider: "RESEND",
      emailFrom: tenant?.email || "teklif@pakketcrm.com",
      whatsappEnabled: true,
      storageMode: "LOCAL",
    };

    if (tenant?.integrationsJson) {
      try {
        integrations = { ...integrations, ...JSON.parse(tenant.integrationsJson) };
      } catch {
        // default
      }
    }

    return NextResponse.json({ tenant, users, integrations, uninvoicedOrders });
  } catch (error) {
    console.error("[SETTINGS_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Ayarlar alınamadı" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Bu işlem için Yönetici yetkisi gerekir" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Geçersiz ayar verisi" }, { status: 400 });

    const existing = await prisma.tenant.findUnique({ where: { id: session.tenantId } });
    if (!existing) return NextResponse.json({ error: "Firma bulunamadı" }, { status: 404 });

    let mergedIntegrations: Record<string, unknown> = {};
    if (existing.integrationsJson) {
      try {
        mergedIntegrations = JSON.parse(existing.integrationsJson);
      } catch {
        mergedIntegrations = {};
      }
    }
    if (parsed.data.integrations) {
      mergedIntegrations = { ...mergedIntegrations, ...parsed.data.integrations };
    }

    const updated = await prisma.tenant.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.plan
          ? {
              plan: parsed.data.plan,
              maxUsers: PLAN_LIMITS[parsed.data.plan] ?? 20,
              subscriptionStatus: "ACTIVE",
            }
          : {}),
        ...(parsed.data.integrations
          ? { integrationsJson: JSON.stringify(mergedIntegrations) }
          : {}),
      },
    });

    return NextResponse.json({ tenant: updated, integrations: mergedIntegrations });
  } catch (error) {
    console.error("[SETTINGS_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Ayarlar güncellenemedi" }, { status: 500 });
  }
}

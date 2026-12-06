import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";

const PRODUCTION_STAGES = [
  "GRAFIK_ONAY",
  "BICAK_KLISE",
  "BASKI",
  "SELEFON_LAK",
  "KESIM_YAPISTIRMA",
  "KALITE_KONTROL",
  "SEVKIYAT",
] as const;

const updateProductionSchema = z.object({
  orderId: z.string().min(1),
  productionStage: z.enum(PRODUCTION_STAGES).optional(),
  shippedQuantity: z.coerce.number().int().min(0).optional(),
  wasteRate: z.coerce.number().min(0).max(100).optional(),
});

const repeatOrderSchema = z.object({
  sourceOrderId: z.string().min(1),
});

function stageToOrderStatus(stage: string, shippedQty: number, totalQty: number): string {
  if (stage === "SEVKIYAT" && shippedQty >= totalQty && totalQty > 0) return "DELIVERED";
  if (stage === "SEVKIYAT") return "SHIPPED";
  if (stage === "KALITE_KONTROL") return "QUALITY_CHECK";
  if (stage === "GRAFIK_ONAY") return "PENDING";
  return "IN_PRODUCTION";
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      where: {
        tenantId: session.tenantId,
        status: { not: "CANCELLED" },
      },
      include: {
        customer: {
          select: { id: true, companyName: true, contactName: true, overdueBalance: true },
        },
        dieTooling: {
          select: { id: true, code: true, shelfLocation: true, type: true },
        },
      },
      orderBy: { dueDate: "asc" },
    });

    const safeOrders = canViewFinancials(session.role)
      ? orders
      : orders.map((o) => ({
          ...o,
          totalAmount: 0,
          estimatedCost: 0,
          customer: { ...o.customer, overdueBalance: 0 },
        }));

    return NextResponse.json({ orders: safeOrders });
  } catch (error) {
    console.error("[PRODUCTION_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Üretim verileri alınamadı" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = updateProductionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz üretim güncelleme verisi" }, { status: 400 });
    }

    const existing = await prisma.order.findFirst({
      where: { id: parsed.data.orderId, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
    }

    const nextStage = parsed.data.productionStage ?? existing.productionStage;
    const nextShipped =
      parsed.data.shippedQuantity !== undefined
        ? Math.min(parsed.data.shippedQuantity, Math.round(existing.quantity * 1.1))
        : existing.shippedQuantity;
    const nextStatus = stageToOrderStatus(nextStage, nextShipped, existing.quantity);

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: {
        productionStage: nextStage,
        shippedQuantity: nextShipped,
        status: nextStatus,
        ...(parsed.data.wasteRate !== undefined ? { wasteRate: parsed.data.wasteRate } : {}),
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true, overdueBalance: true } },
        dieTooling: { select: { id: true, code: true, shelfLocation: true, type: true } },
      },
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("[PRODUCTION_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Üretim aşaması güncellenemedi" }, { status: 500 });
  }
}

// One-click Repeat Order (Re-Order) using same tooling & zero tooling cost
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Tekrar sipariş oluşturma yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = repeatOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Kaynak sipariş belirtilmedi" }, { status: 400 });
    }

    const source = await prisma.order.findFirst({
      where: { id: parsed.data.sourceOrderId, tenantId: session.tenantId },
    });
    if (!source) {
      return NextResponse.json({ error: "Kaynak sipariş bulunamadı" }, { status: 404 });
    }

    const count = await prisma.order.count({ where: { tenantId: session.tenantId } });
    const orderNumber = `SIP-${new Date().getFullYear()}-${String(count + 101).padStart(3, "0")}`;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 12);

    const newOrder = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          tenantId: session.tenantId,
          orderNumber,
          customerId: source.customerId,
          dieToolingId: source.dieToolingId,
          title: `${source.title} (Tekrar Sipariş)`,
          status: "IN_PRODUCTION",
          productionStage: source.dieToolingId ? "BASKI" : "GRAFIK_ONAY",
          totalAmount: source.totalAmount,
          estimatedCost: source.estimatedCost,
          quantity: source.quantity,
          shippedQuantity: 0,
          wasteRate: 0,
          category: source.category,
          dueDate,
          notes: `${source.orderNumber} referans alınarak mevcut bıçak/klişe ile tekrar sipariş açıldı.`,
        },
        include: {
          customer: { select: { id: true, companyName: true, contactName: true } },
          dieTooling: { select: { id: true, code: true, shelfLocation: true } },
        },
      });

      if (source.dieToolingId) {
        await tx.dieTooling.update({
          where: { id: source.dieToolingId },
          data: { usageCount: { increment: 1 } },
        });
      }

      await tx.customer.update({
        where: { id: source.customerId },
        data: { lastOrderDate: new Date() },
      });

      return created;
    });

    return NextResponse.json({ order: newOrder }, { status: 201 });
  } catch (error) {
    console.error("[PRODUCTION_POST_REPEAT]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Tekrar sipariş oluşturulamadı" }, { status: 500 });
  }
}

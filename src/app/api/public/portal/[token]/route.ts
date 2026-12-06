import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const reorderSchema = z.object({
  sourceOrderId: z.string().min(1),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const customer = await prisma.customer.findUnique({
      where: { portalToken: token },
      include: {
        tenant: { select: { name: true, phone: true, email: true } },
        orders: {
          orderBy: { createdAt: "desc" },
          take: 12,
          include: { dieTooling: { select: { code: true } } },
        },
        quotes: { orderBy: { createdAt: "desc" }, take: 8 },
        artworkProofs: { orderBy: { createdAt: "desc" }, take: 8 },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Müşteri portalı bulunamadı" }, { status: 404 });
    }

    return NextResponse.json({ customer });
  } catch (error) {
    console.error("[PORTAL_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Portal yüklenemedi" }, { status: 500 });
  }
}

// Self-service 1-click Repeat Order from Customer Portal
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const customer = await prisma.customer.findUnique({
      where: { portalToken: token },
    });
    if (!customer) {
      return NextResponse.json({ error: "Portal bulunamadı" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz sipariş referansı" }, { status: 400 });
    }

    const source = await prisma.order.findFirst({
      where: { id: parsed.data.sourceOrderId, customerId: customer.id, tenantId: customer.tenantId },
    });
    if (!source) {
      return NextResponse.json({ error: "Kaynak sipariş bulunamadı" }, { status: 404 });
    }

    const count = await prisma.order.count({ where: { tenantId: customer.tenantId } });
    const orderNumber = `SIP-${new Date().getFullYear()}-${String(count + 101).padStart(3, "0")}`;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 12);

    const newOrder = await prisma.order.create({
      data: {
        tenantId: customer.tenantId,
        orderNumber,
        customerId: customer.id,
        dieToolingId: source.dieToolingId,
        title: `${source.title} (Portal Tekrar Sipariş)`,
        status: "PENDING",
        productionStage: source.dieToolingId ? "BASKI" : "GRAFIK_ONAY",
        totalAmount: source.totalAmount,
        estimatedCost: source.estimatedCost,
        quantity: source.quantity,
        shippedQuantity: 0,
        category: source.category,
        dueDate,
        notes: `Müşteri portalından (${source.orderNumber} referansıyla) oluşturuldu.`,
      },
    });

    return NextResponse.json({ order: newOrder }, { status: 201 });
  } catch (error) {
    console.error("[PORTAL_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Tekrar sipariş oluşturulamadı" }, { status: 500 });
  }
}

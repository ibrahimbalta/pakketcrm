import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

const reorderSchema = z.object({
  sourceOrderId: z.string().min(1),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`portal-get:${ip}`, 30, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla istek. Lütfen biraz bekleyin." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const { token } = await context.params;
    // Strict field projection: never expose estimatedCost, wasteRate, creditLimit, overdueBalance, or internal notes
    const customer = await prisma.customer.findUnique({
      where: { portalToken: token },
      select: {
        id: true,
        companyName: true,
        contactName: true,
        email: true,
        city: true,
        tenant: { select: { name: true, phone: true, email: true } },
        orders: {
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            orderNumber: true,
            title: true,
            status: true,
            productionStage: true,
            totalAmount: true,
            quantity: true,
            shippedQuantity: true,
            category: true,
            dueDate: true,
            trackingCode: true,
            createdAt: true,
            dieTooling: { select: { code: true } },
          },
        },
        quotes: {
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true,
            quoteNumber: true,
            title: true,
            status: true,
            totalAmount: true,
            validUntil: true,
            createdAt: true,
          },
        },
        artworkProofs: {
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true,
            title: true,
            version: true,
            status: true,
            approvalToken: true,
            approvedAt: true,
            createdAt: true,
          },
        },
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
    const ip = getClientIp(req);
    const rate = checkRateLimit(`portal-post:${ip}`, 10, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla tekrar sipariş isteği. Lütfen biraz bekleyin." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const { token } = await context.params;
    const customer = await prisma.customer.findUnique({
      where: { portalToken: token },
      select: { id: true, tenantId: true },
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
      where: {
        id: parsed.data.sourceOrderId,
        customerId: customer.id,
        tenantId: customer.tenantId,
      },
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
      select: {
        id: true,
        orderNumber: true,
        title: true,
        status: true,
        productionStage: true,
        totalAmount: true,
        quantity: true,
        category: true,
        dueDate: true,
      },
    });

    return NextResponse.json({ order: newOrder }, { status: 201 });
  } catch (error) {
    console.error("[PORTAL_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Tekrar sipariş oluşturulamadı" }, { status: 500 });
  }
}

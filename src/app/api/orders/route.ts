import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { orderSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "";

    const orders = await prisma.order.findMany({
      where: {
        tenantId: session.tenantId,
        ...(status && status !== "ALL" ? { status } : {}),
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
        quote: { select: { id: true, quoteNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const sanitizedOrders = canViewFinancials(session.role)
      ? orders
      : orders.map((o) => ({ ...o, totalAmount: 0, estimatedCost: 0 }));

    return NextResponse.json({ orders: sanitizedOrders });
  } catch (error) {
    console.error("[ORDERS_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Siparişler alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Sipariş oluşturma yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form doğrulama hatası", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Verify customer belongs to same tenant
    const customer = await prisma.customer.findFirst({
      where: { id: parsed.data.customerId, tenantId: session.tenantId },
    });
    if (!customer) {
      return NextResponse.json({ error: "Seçilen müşteri bulunamadı" }, { status: 404 });
    }

    // Verify optional quoteId belongs to same tenant (prevent cross-tenant IDOR)
    if (parsed.data.quoteId) {
      const quote = await prisma.quote.findFirst({
        where: { id: parsed.data.quoteId, tenantId: session.tenantId },
      });
      if (!quote) {
        return NextResponse.json({ error: "Seçilen teklif bulunamadı" }, { status: 403 });
      }
    }

    const count = await prisma.order.count({ where: { tenantId: session.tenantId } });
    const orderNumber = `SIP-${new Date().getFullYear()}-${String(count + 101).padStart(3, "0")}`;

    const order = await prisma.order.create({
      data: {
        tenantId: session.tenantId,
        orderNumber,
        customerId: parsed.data.customerId,
        quoteId: parsed.data.quoteId || null,
        title: parsed.data.title,
        status: parsed.data.status,
        totalAmount: parsed.data.totalAmount,
        quantity: parsed.data.quantity,
        category: parsed.data.category,
        dueDate: new Date(parsed.data.dueDate),
        trackingCode: parsed.data.trackingCode || null,
        notes: parsed.data.notes || null,
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
      },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("[ORDERS_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Sipariş oluşturulamadı" }, { status: 500 });
  }
}

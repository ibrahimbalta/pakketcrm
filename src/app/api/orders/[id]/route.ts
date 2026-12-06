import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { orderStatusUpdateSchema } from "@/lib/validations";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const { id } = await context.params;

    const order = await prisma.order.findFirst({
      where: { id, tenantId: session.tenantId },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
        dieTooling: { select: { id: true, code: true, shelfLocation: true, type: true } },
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
    }

    const safeOrder = canViewFinancials(session.role)
      ? order
      : { ...order, totalAmount: 0, estimatedCost: 0 };

    return NextResponse.json({ order: safeOrder });
  } catch (error) {
    console.error("[ORDER_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Sipariş alınamadı" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const { id } = await context.params;

    const existing = await prisma.order.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = orderStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçersiz durum bilgisi", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.trackingCode !== undefined
          ? { trackingCode: parsed.data.trackingCode || null }
          : {}),
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
      },
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("[ORDER_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Sipariş güncellenemedi" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Sipariş silme yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const existing = await prisma.order.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
    }

    await prisma.order.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[ORDER_DELETE]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Sipariş silinemedi" }, { status: 500 });
  }
}

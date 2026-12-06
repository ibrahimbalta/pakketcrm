import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";

const quotePatchSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"]).optional(),
  convertToOrder: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Teklif güncelleme yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const existing = await prisma.quote.findFirst({
      where: { id, tenantId: session.tenantId },
      include: { items: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Teklif bulunamadı" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = quotePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz güncelleme verisi" }, { status: 400 });
    }

    if (parsed.data.convertToOrder) {
      if (existing.status === "REJECTED" || existing.status === "EXPIRED") {
        return NextResponse.json(
          { error: "Reddedilmiş veya süresi dolmuş teklif siparişe dönüştürülemez" },
          { status: 400 }
        );
      }

      const existingOrder = await prisma.order.findFirst({
        where: { quoteId: existing.id, tenantId: session.tenantId },
      });
      if (existingOrder) {
        return NextResponse.json(
          { error: "Bu teklif zaten siparişe dönüştürülmüş" },
          { status: 409 }
        );
      }
      const orderCount = await prisma.order.count({ where: { tenantId: session.tenantId } });
      const orderNumber = `SIP-${new Date().getFullYear()}-${String(orderCount + 101).padStart(3, "0")}`;
      const totalQty = existing.items.reduce((sum, i) => sum + i.quantity, 0) || 1000;
      const primaryCategory = existing.items[0]?.category || "Oluklu Koli";

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14);

      const [updatedQuote, order] = await prisma.$transaction([
        prisma.quote.update({
          where: { id: existing.id },
          data: { status: "ACCEPTED" },
        }),
        prisma.order.create({
          data: {
            tenantId: session.tenantId,
            orderNumber,
            customerId: existing.customerId,
            quoteId: existing.id,
            title: existing.title,
            status: "PENDING",
            totalAmount: existing.totalAmount,
            quantity: totalQty,
            category: primaryCategory,
            dueDate,
            notes: `${existing.quoteNumber} numaralı tekliften otomatik oluşturuldu.`,
          },
        }),
      ]);

      return NextResponse.json({ quote: updatedQuote, order });
    }

    const updated = await prisma.quote.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true, email: true } },
        items: true,
      },
    });

    return NextResponse.json({ quote: updated });
  } catch (error) {
    console.error("[QUOTE_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Teklif güncellenemedi" }, { status: 500 });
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
      return NextResponse.json({ error: "Teklif silme yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const existing = await prisma.quote.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Teklif bulunamadı" }, { status: 404 });
    }

    await prisma.quote.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[QUOTE_DELETE]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Teklif silinemedi" }, { status: 500 });
  }
}

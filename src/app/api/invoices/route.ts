import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasRole } from "@/lib/rbac";

const invoiceSchema = z.object({
  orderId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    if (!hasRole(session.role, ["ADMIN", "SALES"])) {
      return NextResponse.json({ error: "E-Fatura kesme yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = invoiceSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Sipariş seçilmedi" }, { status: 400 });

    const order = await prisma.order.findFirst({
      where: { id: parsed.data.orderId, tenantId: session.tenantId },
    });
    if (!order) return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
    if (order.invoiceStatus === "SENT_EFATURA") {
      return NextResponse.json({ error: "Bu sipariş için E-Fatura zaten kesilmiş" }, { status: 409 });
    }

    const invoiceNumber = `EFAT-${new Date().getFullYear()}-${String(
      Math.floor(100000 + Math.random() * 900000)
    )}`;

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        invoiceStatus: "SENT_EFATURA",
        invoiceNumber,
      },
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("[INVOICES_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "E-Fatura oluşturulamadı" }, { status: 500 });
  }
}

import React from "react";
import { NextRequest, NextResponse } from "next/server";
import type { DocumentProps } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    const { id } = await context.params;

    const order = await prisma.order.findFirst({
      where: { id, tenantId: session.tenantId },
      include: {
        tenant: true,
        customer: true,
        dieTooling: true,
      },
    });
    if (!order) return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });

    const origin = req.nextUrl.origin || "http://localhost:3001";
    const workOrderUrl = `${origin}/work-order/${order.id}`;
    const qrDataUrl = await QRCode.toDataURL(workOrderUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#17365D", light: "#FFFFFF" },
    });

    const [{ renderToBuffer }, { WorkOrderPdfDocument }] = await Promise.all([
      import("@react-pdf/renderer"),
      import("@/components/pdf/work-order-pdf-document"),
    ]);

    const buffer = await renderToBuffer(
      React.createElement(WorkOrderPdfDocument, {
        data: {
          orderNumber: order.orderNumber,
          title: order.title,
          category: order.category,
          quantity: order.quantity,
          shippedQuantity: order.shippedQuantity,
          dueDate: format(new Date(order.dueDate), "dd MMM yyyy", { locale: tr }),
          tenantName: order.tenant.name,
          customerName: order.customer.companyName,
          toolingCode: order.dieTooling?.code,
          toolingShelf: order.dieTooling?.shelfLocation,
          notes: order.notes,
          qrDataUrl,
        },
      }) as React.ReactElement<DocumentProps>
    );

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="IsEmri-${order.orderNumber}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[WORK_ORDER_PDF]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "İş emri PDF oluşturulamadı" }, { status: 500 });
  }
}

import React from "react";
import { NextRequest, NextResponse } from "next/server";
import type { DocumentProps } from "@react-pdf/renderer";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Teklif PDF görüntüleme yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const quote = await prisma.quote.findFirst({
      where: { id, tenantId: session.tenantId },
      include: {
        tenant: true,
        customer: true,
        items: true,
      },
    });

    if (!quote) {
      return NextResponse.json({ error: "Teklif bulunamadı" }, { status: 404 });
    }

    let tierOptions: Array<{ quantity: number; unitPrice: number; total: number }> = [];
    if (quote.tierOptionsJson) {
      try {
        tierOptions = JSON.parse(quote.tierOptionsJson);
      } catch {
        tierOptions = [];
      }
    }

    const pdfData = {
      quoteNumber: quote.quoteNumber,
      title: quote.title,
      createdAt: format(new Date(quote.createdAt), "dd MMM yyyy", { locale: tr }),
      validUntil: format(new Date(quote.validUntil), "dd MMM yyyy", { locale: tr }),
      subtotal: quote.subtotal,
      toolingFee: quote.toolingFee,
      isRepeatOrder: quote.isRepeatOrder,
      tierOptions,
      taxRate: quote.taxRate,
      taxAmount: quote.taxAmount,
      totalAmount: quote.totalAmount,
      deliveryTerms: quote.deliveryTerms,
      paymentTerms: quote.paymentTerms,
      notes: quote.notes,
      tenant: {
        name: quote.tenant.name,
        taxNumber: quote.tenant.taxNumber,
        taxOffice: quote.tenant.taxOffice,
        phone: quote.tenant.phone,
        email: quote.tenant.email,
        address: quote.tenant.address,
      },
      customer: {
        companyName: quote.customer.companyName,
        contactName: quote.customer.contactName,
        email: quote.customer.email,
        phone: quote.customer.phone,
        taxNumber: quote.customer.taxNumber,
        taxOffice: quote.customer.taxOffice,
        address: quote.customer.address,
        city: quote.customer.city,
      },
      items: quote.items,
    };

    const [{ renderToBuffer }, { QuotePdfDocument }] = await Promise.all([
      import("@react-pdf/renderer"),
      import("@/components/pdf/quote-pdf-document"),
    ]);

    const buffer = await renderToBuffer(
      React.createElement(QuotePdfDocument, { data: pdfData }) as React.ReactElement<DocumentProps>
    );

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${quote.quoteNumber}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[QUOTE_PDF_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "PDF oluşturulamadı" }, { status: 500 });
  }
}

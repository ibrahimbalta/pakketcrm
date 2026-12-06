import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { quoteSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Tekliflere erişim yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "";

    const quotes = await prisma.quote.findMany({
      where: {
        tenantId: session.tenantId,
        ...(status && status !== "ALL" ? { status } : {}),
      },
      include: {
        customer: {
          select: { id: true, companyName: true, contactName: true, email: true },
        },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ quotes });
  } catch (error) {
    console.error("[QUOTES_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Teklifler alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Teklif oluşturma yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = quoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form doğrulama hatası", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findFirst({
      where: { id: parsed.data.customerId, tenantId: session.tenantId },
    });
    if (!customer) {
      return NextResponse.json({ error: "Seçilen müşteri bulunamadı" }, { status: 404 });
    }

    const itemsWithTotals = parsed.data.items.map((item) => ({
      ...item,
      lineTotal: +(item.quantity * item.unitPrice).toFixed(2),
    }));
    const itemsSubtotal = itemsWithTotals.reduce((acc, it) => acc + it.lineTotal, 0);
    const effectiveTooling = parsed.data.isRepeatOrder ? 0 : parsed.data.toolingFee;
    const subtotal = +(itemsSubtotal + effectiveTooling).toFixed(2);
    const taxAmount = +(subtotal * (parsed.data.taxRate / 100)).toFixed(2);
    const totalAmount = +(subtotal + taxAmount).toFixed(2);

    // Optional automatic 3-tier volume pricing based on primary item
    let tierOptionsJson: string | null = null;
    if (parsed.data.includeTieredPricing && itemsWithTotals[0]) {
      const base = itemsWithTotals[0];
      const tiers = [
        {
          quantity: base.quantity,
          unitPrice: +base.unitPrice.toFixed(2),
          total: +(base.quantity * base.unitPrice).toFixed(2),
        },
        {
          quantity: base.quantity * 2,
          unitPrice: +(base.unitPrice * 0.91).toFixed(2),
          total: +(base.quantity * 2 * base.unitPrice * 0.91).toFixed(2),
        },
        {
          quantity: base.quantity * 5,
          unitPrice: +(base.unitPrice * 0.82).toFixed(2),
          total: +(base.quantity * 5 * base.unitPrice * 0.82).toFixed(2),
        },
      ];
      tierOptionsJson = JSON.stringify(tiers);
    }

    const count = await prisma.quote.count({ where: { tenantId: session.tenantId } });
    const quoteNumber = `TKL-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`;

    const quote = await prisma.quote.create({
      data: {
        tenantId: session.tenantId,
        quoteNumber,
        customerId: parsed.data.customerId,
        title: parsed.data.title,
        status: parsed.data.status,
        subtotal,
        toolingFee: effectiveTooling,
        isRepeatOrder: parsed.data.isRepeatOrder,
        tierOptionsJson,
        taxRate: parsed.data.taxRate,
        taxAmount,
        totalAmount,
        validUntil: new Date(parsed.data.validUntil),
        deliveryTerms: parsed.data.deliveryTerms,
        paymentTerms: parsed.data.paymentTerms,
        notes: parsed.data.notes || null,
        items: {
          create: itemsWithTotals,
        },
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true, email: true } },
        items: true,
      },
    });

    return NextResponse.json({ quote }, { status: 201 });
  } catch (error) {
    console.error("[QUOTES_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Teklif oluşturulamadı" }, { status: 500 });
  }
}

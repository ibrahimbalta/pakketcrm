import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { calculateMachineSchedule } from "@/lib/packaging-intelligence";

const repriceSchema = z.object({
  quoteIds: z.array(z.string().min(1)).min(1),
  increasePercent: z.coerce.number().min(0.5).max(100),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const [openQuotes, activeOrders, toolings] = await Promise.all([
      prisma.quote.findMany({
        where: { tenantId: session.tenantId, status: { in: ["DRAFT", "SENT"] } },
        include: {
          customer: { select: { companyName: true } },
          items: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: {
          tenantId: session.tenantId,
          status: { in: ["PENDING", "IN_PRODUCTION", "QUALITY_CHECK"] },
        },
        include: { customer: { select: { companyName: true } } },
      }),
      prisma.dieTooling.findMany({
        where: { tenantId: session.tenantId, status: "ACTIVE" },
        include: { customer: { select: { companyName: true } } },
        take: 10,
      }),
    ]);

    const machineSchedule = calculateMachineSchedule(activeOrders);

    // Build realistic deckle jobs from active die toolings (unfolded blank width in cm)
    const deckleJobs = toolings.map((t) => ({
      id: t.id,
      label: `${t.code} (${t.customer.companyName.split(" ")[0]})`,
      blankWidthCm: Math.min(180, Math.max(30, Math.round((t.widthMm + t.heightMm + 40) / 10))),
    }));

    return NextResponse.json({
      openQuotes: canViewFinancials(session.role)
        ? openQuotes.map((q) => ({
            id: q.id,
            quoteNumber: q.quoteNumber,
            title: q.title,
            customerName: q.customer.companyName,
            totalAmount: q.totalAmount,
            status: q.status,
          }))
        : [],
      machineSchedule,
      deckleJobs,
    });
  } catch (error) {
    console.error("[OPTIMIZATION_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Optimizasyon verileri alınamadı" }, { status: 500 });
  }
}

// One-click Bulk Quote Reprice for FX / Paper Price Protection
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Toplu fiyat revize yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = repriceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz revize parametreleri" }, { status: 400 });
    }

    const factor = 1 + parsed.data.increasePercent / 100;
    const quotes = await prisma.quote.findMany({
      where: {
        tenantId: session.tenantId,
        id: { in: parsed.data.quoteIds },
        status: { in: ["DRAFT", "SENT"] },
      },
      include: { items: true },
    });

    let updatedCount = 0;
    for (const q of quotes) {
      await prisma.$transaction(async (tx) => {
        let itemsSub = 0;
        for (const item of q.items) {
          const nextUnit = +(item.unitPrice * factor).toFixed(2);
          const nextLine = +(nextUnit * item.quantity).toFixed(2);
          itemsSub += nextLine;
          await tx.quoteItem.update({
            where: { id: item.id },
            data: { unitPrice: nextUnit, lineTotal: nextLine },
          });
        }
        const nextSub = +(itemsSub + q.toolingFee).toFixed(2);
        const nextTax = +(nextSub * (q.taxRate / 100)).toFixed(2);
        const nextTotal = +(nextSub + nextTax).toFixed(2);

        await tx.quote.update({
          where: { id: q.id },
          data: {
            subtotal: nextSub,
            taxAmount: nextTax,
            totalAmount: nextTotal,
            notes: `${q.notes ? `${q.notes} | ` : ""}Kur/Kağıt +%${parsed.data.increasePercent} otomatik revize uygulandı.`,
          },
        });
      });
      updatedCount += 1;
    }

    return NextResponse.json({ updatedCount });
  } catch (error) {
    console.error("[OPTIMIZATION_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Toplu teklif revizesi başarısız" }, { status: 500 });
  }
}

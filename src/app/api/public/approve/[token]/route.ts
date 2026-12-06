import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

const customerDecisionSchema = z.object({
  decision: z.enum(["APPROVED", "REVISION_REQUESTED"]),
  approverName: z.string().min(2, "Ad Soyad giriniz").max(100),
  revisionNotes: z.string().max(600).optional(),
});

// Public token-scoped endpoint for end-customer digital print approval
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const proof = await prisma.artworkProof.findUnique({
      where: { approvalToken: token },
      include: {
        tenant: { select: { name: true, phone: true, email: true } },
        customer: { select: { companyName: true, contactName: true } },
      },
    });

    if (!proof) {
      return NextResponse.json({ error: "Geçersiz veya süresi dolmuş onay bağlantısı" }, { status: 404 });
    }

    return NextResponse.json({ proof });
  } catch (error) {
    console.error("[PUBLIC_APPROVE_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Onay bilgisi alınamadı" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`approve:${ip}`, 15, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Çok fazla istek. Lütfen biraz bekleyin." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const { token } = await context.params;
    const proof = await prisma.artworkProof.findUnique({
      where: { approvalToken: token },
    });

    if (!proof) {
      return NextResponse.json({ error: "Onay bağlantısı bulunamadı" }, { status: 404 });
    }

    // Immutable audit trail: once approved, prevent tampering or overwriting
    if (proof.status === "APPROVED") {
      return NextResponse.json(
        { error: "Bu baskı onayı zaten kesinleşmiş ve değiştirilemez" },
        { status: 409 }
      );
    }

    const body = await req.json();
    const parsed = customerDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Lütfen ad soyad ve gerekli alanları doldurun" }, { status: 400 });
    }

    const updated = await prisma.artworkProof.update({
      where: { id: proof.id },
      data: {
        status: parsed.data.decision,
        approvedByName: parsed.data.approverName,
        approvedAt: parsed.data.decision === "APPROVED" ? new Date() : null,
        revisionNotes:
          parsed.data.decision === "REVISION_REQUESTED"
            ? parsed.data.revisionNotes || "Revize talep edildi"
            : null,
      },
      include: {
        tenant: { select: { name: true, phone: true, email: true } },
        customer: { select: { companyName: true, contactName: true } },
      },
    });

    // If linked to an order waiting at GRAFIK_ONAY, auto-advance to BICAK_KLISE on approval!
    if (parsed.data.decision === "APPROVED" && proof.orderId) {
      await prisma.order.updateMany({
        where: { id: proof.orderId, tenantId: proof.tenantId, productionStage: "GRAFIK_ONAY" },
        data: { productionStage: "BICAK_KLISE", status: "IN_PRODUCTION" },
      });
    }

    return NextResponse.json({ proof: updated });
  } catch (error) {
    console.error("[PUBLIC_APPROVE_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Onay kaydedilemedi" }, { status: 500 });
  }
}

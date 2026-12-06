import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createProofSchema = z.object({
  customerId: z.string().min(1),
  title: z.string().min(3).max(160),
  version: z.string().min(1).max(20).default("v1"),
  dimensionsText: z.string().min(2).max(120),
  printSpecs: z.string().min(2).max(250),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const proofs = await prisma.artworkProof.findMany({
      where: { tenantId: session.tenantId },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
        order: { select: { id: true, orderNumber: true } },
        quote: { select: { id: true, quoteNumber: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ proofs });
  } catch (error) {
    console.error("[PROOFS_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Baskı onayları alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const body = await req.json();
    const parsed = createProofSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Form doğrulama hatası" }, { status: 400 });
    }

    const customer = await prisma.customer.findFirst({
      where: { id: parsed.data.customerId, tenantId: session.tenantId },
    });
    if (!customer) return NextResponse.json({ error: "Müşteri bulunamadı" }, { status: 404 });

    const approvalToken = crypto.randomBytes(12).toString("hex");
    const proof = await prisma.artworkProof.create({
      data: {
        ...parsed.data,
        tenantId: session.tenantId,
        approvalToken,
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
      },
    });

    return NextResponse.json({ proof }, { status: 201 });
  } catch (error) {
    console.error("[PROOFS_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Baskı onayı oluşturulamadı" }, { status: 500 });
  }
}

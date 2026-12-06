import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createSampleSchema = z.object({
  customerId: z.string().min(1),
  title: z.string().min(3).max(160),
  sampleType: z.enum(["KESIM_NUMUNESI", "BASKILI_NUMUNE", "MALZEME_KARTELASI"]).default("KESIM_NUMUNESI"),
  dimensionsText: z.string().min(2).max(100),
  carrier: z.string().max(60).optional().or(z.literal("")),
  trackingCode: z.string().max(60).optional().or(z.literal("")),
  followUpDate: z.string().min(1),
  notes: z.string().max(500).optional().or(z.literal("")),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const samples = await prisma.sampleRequest.findMany({
      where: { tenantId: session.tenantId },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
      },
      orderBy: { followUpDate: "asc" },
    });

    return NextResponse.json({ samples });
  } catch (error) {
    console.error("[SAMPLES_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Numuneler alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const body = await req.json();
    const parsed = createSampleSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Form doğrulama hatası" }, { status: 400 });

    const customer = await prisma.customer.findFirst({
      where: { id: parsed.data.customerId, tenantId: session.tenantId },
    });
    if (!customer) return NextResponse.json({ error: "Müşteri bulunamadı" }, { status: 404 });

    const count = await prisma.sampleRequest.count({ where: { tenantId: session.tenantId } });
    const sampleNumber = `NUM-${new Date().getFullYear()}-${String(count + 14).padStart(3, "0")}`;

    const sample = await prisma.sampleRequest.create({
      data: {
        tenantId: session.tenantId,
        customerId: parsed.data.customerId,
        sampleNumber,
        title: parsed.data.title,
        sampleType: parsed.data.sampleType,
        dimensionsText: parsed.data.dimensionsText,
        carrier: parsed.data.carrier || null,
        trackingCode: parsed.data.trackingCode || null,
        status: parsed.data.trackingCode ? "SHIPPED" : "PREPARING",
        sentAt: parsed.data.trackingCode ? new Date() : null,
        followUpDate: new Date(parsed.data.followUpDate),
        notes: parsed.data.notes || null,
      },
      include: {
        customer: { select: { id: true, companyName: true, contactName: true } },
      },
    });

    return NextResponse.json({ sample }, { status: 201 });
  } catch (error) {
    console.error("[SAMPLES_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Numune kaydı oluşturulamadı" }, { status: 500 });
  }
}

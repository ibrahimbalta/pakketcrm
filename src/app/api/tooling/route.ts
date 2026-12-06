import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const toolingSchema = z.object({
  customerId: z.string().min(1, "Müşteri seçiniz"),
  code: z.string().min(2, "Bıçak/Klişe kodu gereklidir").max(40),
  type: z.enum(["BICAK", "KLISE"]).default("BICAK"),
  name: z.string().min(3, "Tanım en az 3 karakter olmalıdır").max(140),
  widthMm: z.coerce.number().positive(),
  lengthMm: z.coerce.number().positive(),
  heightMm: z.coerce.number().min(0),
  unit: z.enum(["mm", "cm"]).default("mm"),
  shelfLocation: z.string().min(2, "Raf konumu gereklidir").max(60),
  costAmount: z.coerce.number().min(0).default(0),
  status: z.enum(["ACTIVE", "MAINTENANCE", "ARCHIVED"]).default("ACTIVE"),
  notes: z.string().max(500).optional().or(z.literal("")),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const toolings = await prisma.dieTooling.findMany({
      where: { tenantId: session.tenantId },
      include: {
        customer: { select: { id: true, companyName: true } },
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ toolings });
  } catch (error) {
    console.error("[TOOLING_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Bıçak ve klişe arşivi alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const body = await req.json();
    const parsed = toolingSchema.safeParse(body);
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
      return NextResponse.json({ error: "Müşteri bulunamadı" }, { status: 404 });
    }

    const tooling = await prisma.dieTooling.create({
      data: {
        ...parsed.data,
        tenantId: session.tenantId,
      },
      include: {
        customer: { select: { id: true, companyName: true } },
      },
    });

    return NextResponse.json({ tooling }, { status: 201 });
  } catch (error) {
    console.error("[TOOLING_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Kayıt oluşturulamadı (kod benzersiz olmalıdır)" }, { status: 400 });
  }
}

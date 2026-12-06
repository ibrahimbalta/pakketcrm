import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createMaterialSchema = z.object({
  code: z.string().min(2).max(40),
  name: z.string().min(3).max(140),
  category: z.enum([
    "KAGIT_TABAKA",
    "OLUKLU_LEVHA",
    "BOBIN_FILM",
    "MUREKKEP_LAK",
    "YAPISTIRICI",
  ]),
  unit: z.enum(["kg", "m2", "adet", "rulo"]),
  currentStock: z.coerce.number().min(0),
  minStock: z.coerce.number().min(0),
  unitCost: z.coerce.number().min(0),
  supplierName: z.string().min(2).max(120),
  supplierPhone: z.string().max(30).optional().or(z.literal("")),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const materials = await prisma.rawMaterial.findMany({
      where: { tenantId: session.tenantId },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ materials });
  } catch (error) {
    console.error("[INVENTORY_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Stok verileri alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const body = await req.json();
    const parsed = createMaterialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Form doğrulama hatası" }, { status: 400 });
    }

    const material = await prisma.rawMaterial.create({
      data: {
        ...parsed.data,
        tenantId: session.tenantId,
      },
    });

    return NextResponse.json({ material }, { status: 201 });
  } catch (error) {
    console.error("[INVENTORY_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Hammadde eklenemedi (kod benzersiz olmalıdır)" }, { status: 400 });
  }
}

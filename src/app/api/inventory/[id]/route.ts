import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const stockAdjustSchema = z.object({
  delta: z.coerce.number(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    const { id } = await context.params;

    const existing = await prisma.rawMaterial.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) return NextResponse.json({ error: "Stok kartı bulunamadı" }, { status: 404 });

    const body = await req.json();
    const parsed = stockAdjustSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Geçersiz miktar" }, { status: 400 });

    const nextStock = Math.max(0, +(existing.currentStock + parsed.data.delta).toFixed(2));
    const updated = await prisma.rawMaterial.update({
      where: { id: existing.id },
      data: { currentStock: nextStock },
    });

    return NextResponse.json({ material: updated });
  } catch (error) {
    console.error("[INVENTORY_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Stok güncellenemedi" }, { status: 500 });
  }
}

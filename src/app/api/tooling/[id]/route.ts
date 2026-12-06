import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const toolingPatchSchema = z.object({
  status: z.enum(["ACTIVE", "MAINTENANCE", "ARCHIVED"]).optional(),
  shelfLocation: z.string().min(2).max(60).optional(),
  incrementUsage: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    const { id } = await context.params;

    const existing = await prisma.dieTooling.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    const body = await req.json();
    const parsed = toolingPatchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });

    const updated = await prisma.dieTooling.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.shelfLocation ? { shelfLocation: parsed.data.shelfLocation } : {}),
        ...(parsed.data.incrementUsage ? { usageCount: { increment: 1 } } : {}),
      },
    });

    return NextResponse.json({ tooling: updated });
  } catch (error) {
    console.error("[TOOLING_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Güncellenemedi" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    const { id } = await context.params;

    const existing = await prisma.dieTooling.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    await prisma.dieTooling.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[TOOLING_DELETE]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Silinemedi" }, { status: 500 });
  }
}

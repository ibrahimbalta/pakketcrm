import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasRole } from "@/lib/rbac";
import { sanitizeDownloadFilename } from "@/lib/security";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const { id } = await context.params;

    const attachment = await prisma.attachment.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!attachment) {
      return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 404 });
    }

    // Prevent path traversal
    const safeName = path.basename(attachment.storedName);
    const baseDir =
      process.env.NETLIFY || process.env.VERCEL
        ? path.join("/tmp", "pakketcrm-storage")
        : path.join(process.cwd(), "storage");
    const filePath = path.join(baseDir, session.tenantId, safeName);

    const data = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(sanitizeDownloadFilename(attachment.originalName))}"`,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[FILE_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dosya okunamadı" }, { status: 404 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const { id } = await context.params;

    const attachment = await prisma.attachment.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!attachment) {
      return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 404 });
    }
    if (!hasRole(session.role, ["ADMIN", "SALES"]) && attachment.uploadedById !== session.userId) {
      return NextResponse.json({ error: "Bu dosyayı silme yetkiniz yok" }, { status: 403 });
    }

    const safeName = path.basename(attachment.storedName);
    const baseDir =
      process.env.NETLIFY || process.env.VERCEL
        ? path.join("/tmp", "pakketcrm-storage")
        : path.join(process.cwd(), "storage");
    const filePath = path.join(baseDir, session.tenantId, safeName);
    await fs.unlink(filePath).catch(() => {});
    await prisma.attachment.delete({ where: { id: attachment.id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[FILE_DELETE]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dosya silinemedi" }, { status: 500 });
  }
}

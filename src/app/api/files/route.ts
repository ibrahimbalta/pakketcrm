import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sanitizeDownloadFilename, validateFileMagicBytes } from "@/lib/security";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function getStorageDir(tenantId: string): string {
  const baseDir =
    process.env.NETLIFY || process.env.VERCEL
      ? path.join("/tmp", "pakketcrm-storage")
      : path.join(process.cwd(), "storage");
  return path.join(baseDir, tenantId);
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get("customerId") || undefined;
    const quoteId = searchParams.get("quoteId") || undefined;
    const orderId = searchParams.get("orderId") || undefined;

    const files = await prisma.attachment.findMany({
      where: {
        tenantId: session.tenantId,
        ...(customerId ? { customerId } : {}),
        ...(quoteId ? { quoteId } : {}),
        ...(orderId ? { orderId } : {}),
      },
      include: {
        customer: { select: { id: true, companyName: true } },
        quote: { select: { id: true, quoteNumber: true } },
        order: { select: { id: true, orderNumber: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ files });
  } catch (error) {
    console.error("[FILES_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dosyalar listelenemedi" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const category = String(formData.get("category") || "TECHNICAL_DRAWING");
    const customerId = formData.get("customerId") ? String(formData.get("customerId")) : null;
    const quoteId = formData.get("quoteId") ? String(formData.get("quoteId")) : null;
    const orderId = formData.get("orderId") ? String(formData.get("orderId")) : null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Yüklenecek dosya bulunamadı" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Yalnızca PDF, PNG, JPG ve WebP dosyaları kabul edilir" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Dosya boyutu en fazla 10 MB olabilir" },
        { status: 400 }
      );
    }

    // Validate ALL relational IDs belong to current tenant (prevent cross-tenant IDOR linking)
    if (customerId) {
      const cust = await prisma.customer.findFirst({
        where: { id: customerId, tenantId: session.tenantId },
      });
      if (!cust) {
        return NextResponse.json({ error: "Geçersiz müşteri referansı" }, { status: 403 });
      }
    }
    if (quoteId) {
      const quote = await prisma.quote.findFirst({
        where: { id: quoteId, tenantId: session.tenantId },
      });
      if (!quote) {
        return NextResponse.json({ error: "Geçersiz teklif referansı" }, { status: 403 });
      }
    }
    if (orderId) {
      const order = await prisma.order.findFirst({
        where: { id: orderId, tenantId: session.tenantId },
      });
      if (!order) {
        return NextResponse.json({ error: "Geçersiz sipariş referansı" }, { status: 403 });
      }
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const magicCheck = validateFileMagicBytes(rawBuffer, file.type);
    if (!magicCheck.valid) {
      return NextResponse.json(
        { error: magicCheck.reason || "Geçersiz dosya içeriği" },
        { status: 400 }
      );
    }
    const storageDir = getStorageDir(session.tenantId);
    await fs.mkdir(storageDir, { recursive: true });

    let finalBuffer: Buffer = rawBuffer;
    let finalMime = file.type;
    let ext = file.type === "application/pdf" ? ".pdf" : ".webp";

    // Server-side image optimization via Sharp
    if (file.type.startsWith("image/")) {
      finalBuffer = await sharp(rawBuffer)
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      finalMime = "image/webp";
      ext = ".webp";
    }

    const safeId = crypto.randomUUID();
    const storedName = `${safeId}${ext}`;
    const fullPath = path.join(storageDir, storedName);

    await fs.writeFile(fullPath, finalBuffer);

    const attachment = await prisma.attachment.create({
      data: {
        tenantId: session.tenantId,
        customerId,
        quoteId,
        orderId,
        originalName: sanitizeDownloadFilename(file.name),
        storedName,
        mimeType: finalMime,
        sizeBytes: finalBuffer.byteLength,
        category: ["TECHNICAL_DRAWING", "PRODUCT_IMAGE", "DOCUMENT"].includes(category)
          ? category
          : "TECHNICAL_DRAWING",
        uploadedById: session.userId,
      },
      include: {
        customer: { select: { id: true, companyName: true } },
      },
    });

    return NextResponse.json({ file: attachment }, { status: 201 });
  } catch (error) {
    console.error("[FILES_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dosya yüklenemedi" }, { status: 500 });
  }
}

import type { NextRequest } from "next/server";

// ============================================================================
// 1. Sliding-Window In-Memory Rate Limiter (Brute-force & Abuse Protection)
// ============================================================================
interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();

  // Opportunistic cleanup to avoid unbounded memory growth
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function resetRateLimits(): void {
  rateBuckets.clear();
}

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

// ============================================================================
// 2. Strong Password Policy
// ============================================================================
export function validatePasswordStrength(password: string): {
  valid: boolean;
  reason?: string;
} {
  if (password.length < 8) {
    return { valid: false, reason: "Şifre en az 8 karakter olmalıdır" };
  }
  if (password.length > 128) {
    return { valid: false, reason: "Şifre en fazla 128 karakter olabilir" };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, reason: "Şifre en az 1 büyük harf içermelidir" };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, reason: "Şifre en az 1 küçük harf içermelidir" };
  }
  if (!/\d/.test(password)) {
    return { valid: false, reason: "Şifre en az 1 rakam içermelidir" };
  }
  return { valid: true };
}

// ============================================================================
// 3. Magic-Byte File Content Verification (Anti-Spoofing & Anti-SVG/XSS)
// ============================================================================
export function validateFileMagicBytes(
  buffer: Buffer,
  claimedMime: string
): { valid: boolean; reason?: string } {
  if (!buffer || buffer.length < 8) {
    return { valid: false, reason: "Dosya içeriği boş veya geçersiz" };
  }

  // Explicitly block active web payloads (SVG, HTML, XML, JS) regardless of claimed MIME
  const headText = buffer.subarray(0, 256).toString("utf8").trimStart().toLowerCase();
  if (
    headText.startsWith("<svg") ||
    headText.startsWith("<?xml") ||
    headText.startsWith("<!doctype html") ||
    headText.startsWith("<html") ||
    headText.startsWith("<script")
  ) {
    return { valid: false, reason: "SVG, HTML veya aktif betik içeren dosyalar engellendi" };
  }

  if (claimedMime === "application/pdf") {
    const isPdf =
      buffer[0] === 0x25 && // %
      buffer[1] === 0x50 && // P
      buffer[2] === 0x44 && // D
      buffer[3] === 0x46 && // F
      buffer[4] === 0x2d; // -
    return isPdf
      ? { valid: true }
      : { valid: false, reason: "Dosya gerçek bir PDF imzasına (%PDF-) sahip değil" };
  }

  if (claimedMime === "image/png") {
    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    return isPng
      ? { valid: true }
      : { valid: false, reason: "Dosya gerçek bir PNG imzasına sahip değil" };
  }

  if (claimedMime === "image/jpeg") {
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    return isJpeg
      ? { valid: true }
      : { valid: false, reason: "Dosya gerçek bir JPEG imzasına sahip değil" };
  }

  if (claimedMime === "image/webp") {
    const isWebp =
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP";
    return isWebp
      ? { valid: true }
      : { valid: false, reason: "Dosya gerçek bir WebP imzasına sahip değil" };
  }

  return { valid: false, reason: "Desteklenmeyen dosya türü" };
}

// ============================================================================
// 4. CSV Formula Injection & Header Injection Sanitizers
// ============================================================================
export function sanitizeCsvCell(val: string | number | null | undefined): string {
  let s = String(val ?? "");
  // Neutralize Excel/Calc formula injection (DDE / CSV Injection)
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

export function sanitizeDownloadFilename(name: string): string {
  const cleaned = name
    .replace(/[\r\n"\\/:*?<>|]/g, "_")
    .replace(/\.\.+/g, ".")
    .trim()
    .slice(0, 140);
  return cleaned || "document";
}

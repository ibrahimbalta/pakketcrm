# PAKKETCRM — Canlıya Çıkış (Production Deploy) Rehberi

## 1. PostgreSQL Veritabanı Kurulumu (Neon veya Supabase)
1. [Neon](https://neon.tech) veya [Supabase](https://supabase.com) üzerinden ücretsiz PostgreSQL veritabanı açın.
2. `prisma/schema.prisma` içindeki `provider = "sqlite"` satırını `provider = "postgresql"` olarak değiştirin.
3. `.env` dosyanıza `DATABASE_URL="postgresql://..."` ve güçlü bir `AUTH_SECRET` ekleyin.
4. Şemayı canlı veritabanına aktarın:
   ```bash
   npx prisma db push
   npm run db:seed
   ```

## 2. Vercel Üzerinden 2 Dakikada Yayınlama
1. Projeyi GitHub deponuza gönderin.
2. Vercel'de **New Project** diyerek depoyu seçin.
3. `.env.example` içindeki değişkenleri Vercel Environment Variables alanına ekleyin.
4. **Deploy** butonuna basın.

## 3. İlk 3 Pilot Fabrika Kontrol Listesi
- [ ] Kendi logonuz ve firma vergi bilgilerinizi `Tenant` tablosunda güncelleyin.
- [ ] Mevcut müşteri listenizi `/customers` → **Excel/CSV Yükle** ile 10 saniyede içeri aktarın.
- [ ] En çok kullanılan 10 kesim bıçağını `/tooling` ekranına raf konumuyla kaydedin.
- [ ] Atölye tabletine `/login` → **Atölye / Üretim (OPERATIONS)** hesabı ile giriş yapın (fiyatlar gizli, sadece üretim panosu ve QR iş emirleri açık).
- [ ] İlk müşteriye `/quotes` üzerinden kademeli PDF teklif ve `/approvals` üzerinden WhatsApp dijital baskı onay linki gönderin.

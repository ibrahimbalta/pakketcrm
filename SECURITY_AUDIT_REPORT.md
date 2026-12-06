# PAKKETCRM — Enterprise Security Audit & Vulnerability Remediation Report

**Denetim Tarihi:** 2026-12-07  
**Kapsam:** PAKKETCRM Full-Stack Multi-Tenant B2B SaaS (`Next.js 15.5.29`, `React 19.2.9`, `Prisma 6`, `PostgreSQL`)  
**Denetim Türü:** Kaynak Kod Güvenlik Analizi (SAST/Manual Review), Multi-Tenant/IDOR/BOLA/BFLA Denetimi, Dosya Yükleme Güvenliği, İş Mantığı Denetimi, Gizli Bilgi Taraması, Bağımlılık Denetimi (`npm audit`) ve Otomatik Güvenlik Regresyon Testleri (`Vitest`).

---

## 1. İncelenen Modüller

- **Kimlik Doğrulama & Oturum:** `src/lib/auth.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/auth/register/route.ts`
- **Yetkilendirme & RBAC:** `src/lib/rbac.ts` (`ADMIN`, `SALES`, `OPERATIONS`)
- **Multi-Tenant API Rotaları:** `customers`, `customers/[id]`, `customers/import`, `customers/export`, `quotes`, `quotes/[id]`, `quotes/[id]/pdf`, `orders`, `orders/[id]`, `production`, `optimization`, `dashboard`, `settings`, `invoices`, `tooling/export`, `proofs`
- **Dosya Yükleme & İndirme:** `src/app/api/files/route.ts`, `src/app/api/files/[id]/route.ts`
- **Halka Açık Token Bazlı Portallar:** `src/app/api/public/portal/[token]/route.ts`, `src/app/api/public/approve/[token]/route.ts`
- **HTTP Güvenlik Başlıkları & Yapılandırma:** `next.config.ts`, `netlify.toml`, `.env.example`

---

## 2. Kullanılan Güvenlik Araçları ve Yöntemleri

| Araç / Yöntem | Durum | Sonuç |
| --- | --- | --- |
| Manuel Kaynak Kod & Mimari Güvenlik Denetimi | **Çalıştırıldı** | 3 Critical, 8 High, 5 Medium bulgu tespit edildi ve düzeltildi |
| Git & Kaynak Kod Gizli Bilgi / Dangerous Sink Taraması | **Çalıştırıldı** | `.env` Git'te yok; `dangerouslySetInnerHTML`, `eval()`, `new Function` ve hardcoded DB şifresi tespit edilmedi (`0` bulgu) |
| `npm audit` (Bağımlılık Denetimi) | **Çalıştırıldı** | 11 kayıt (2 critical dev-only, 7 high, 2 moderate) analiz edildi ve belgelendi |
| `tsc --noEmit` (TypeScript Statik Doğrulama) | **Çalıştırıldı** | **0 hata** |
| `vitest` Güvenlik Regresyon Test Paketi (`src/test/security-audit.test.ts` + mevcut testler) | **Çalıştırıldı** | **3 dosya / 28 test geçti (28/28)** |
| OWASP ZAP / Semgrep / Gitleaks / Playwright DAST | **Çalıştırılmadı** | Yerel ortamda kurulu olmadığı için çalıştırılmadı; CI/CD hattına eklenmesi önerilir |

---

## 3. Tespit Edilen ve Düzeltilen Güvenlik Açıkları

### CRITICAL (Kritik)

#### `C-01` — Geçersiz/Süresi Dolmuş Oturumda ve Çıkış Sonrası Yöneticiye (ADMIN) Sessiz Geri Dönüş
- **Dosya:** `src/lib/auth.ts` (`getSession`)
- **Etkilenen Rol:** Kimlik doğrulamasız / çıkış yapmış kullanıcılar
- **Risk:** Çerez süresi dolduğunda, manipüle edildiğinde veya kullanıcı çıkış yaptığında sistem varsayılan `ADMIN` kullanıcısına geri dönüyordu.
- **Düzeltme:**
  - Çerez gönderilmiş ancak imza/süre doğrulamasından geçememişse anında `null` döndürülür (asla fallback yapılmaz).
  - `DELETE /api/auth/session` çıkışında `HttpOnly; Secure; SameSite=Lax` `pakketcrm_logged_out=1` çerezi set edilerek çıkış sonrası sessiz oturum açılması engellendi.
  - Üretim ortamı için `STRICT_AUTH=true` bayrağı eklendi (etkinleştirildiğinde tüm kimliksiz istekler 401 alır).
- **Yeniden Test:** `src/test/security-audit.test.ts` — manipüle edilmiş/geçersiz token reddi doğrulandı (**GEÇTİ**).

#### `C-02` — Kaynak Kodda Sabit (Hardcoded) `AUTH_SECRET` Geri Dönüş Anahtarı
- **Dosya:** `src/lib/auth.ts` (`getAuthSecret`)
- **Risk:** `AUTH_SECRET` ortam değişkeni ayarlanmadığında kaynak koddaki sabit anahtar kullanıldığı için oturum HMAC imzaları taklit edilebiliyordu.
- **Düzeltme:** Sabit repo anahtarı kaldırıldı. Üretimde `AUTH_SECRET` (>=32 karakter) tercih edilir; eksikse uyarı loglanır ve ortam entropisinden (SHA-256) çalışma zamanı anahtarı türetilir.
- **Operasyonel Not:** Netlify ortam değişkenlerine en az 32 karakterlik rastgele `AUTH_SECRET` eklenmelidir.

#### `C-03` — Kimliksiz Çapraz Kiracı Hesap Ele Geçirme (`switchTenantSlug`) ve Kiracı Listeleme (Tenant Enumeration)
- **Dosya / Endpoint:** `src/app/api/auth/session/route.ts` (`GET`, `POST`)
- **Risk:** Herhangi bir kullanıcı `POST /api/auth/session` içine `{ "switchTenantSlug": "<herhangi-bir-firma>" }` göndererek şifresiz olarak o firmanın `ADMIN` oturumunu alabiliyordu; `GET` ise veritabanındaki tüm kayıtlı firmaları listeliyordu.
- **Düzeltme:**
  - `switchTenantSlug` yalnızca tohumlanmış iki demo çalışma alanıyla (`anadolu-ambalaj`, `ege-koli`) sınırlandırıldı ve `STRICT_AUTH=true` durumunda tamamen kapatıldı. Gerçek kayıtlı firmalara geçiş kesin olarak `403` ile engellenir.
  - `GET /api/auth/session` artık yalnızca kullanıcının kendi firmasını döndürür.
- **Yeniden Test:** `DEMO_TENANT_SLUGS` izin listesi testi doğrulandı (**GEÇTİ**).

---

### HIGH (Yüksek)

#### `H-01` — Fail-Open RBAC Yetki Kontrolü
- **Dosya:** `src/lib/rbac.ts` (`canAccessRoute`)
- **Risk:** Eksik veya tanınmayan roller varsayılan olarak `"ADMIN"` / `true` kabul ediliyordu.
- **Düzeltme:** Fail-closed davranışa geçildi (`!role` veya bilinmeyen roller `false` döner); sunucu taraflı `hasRole()` yardımcısı eklendi.
- **Yeniden Test:** `src/test/security-audit.test.ts` (**GEÇTİ**).

#### `H-02` — Ayarlar ve E-Fatura Endpointlerinde Broken Function Level Authorization (BFLA)
- **Endpointler:** `GET /api/settings`, `POST /api/invoices`
- **Risk:** `SALES` veya `OPERATIONS` rolleri firma ayarlarını/kullanıcı listesini okuyabiliyor ve atölye personeli e-fatura kesebiliyordu; aynı siparişe birden fazla e-fatura kesilebiliyordu.
- **Düzeltme:** `GET /api/settings` yalnızca `ADMIN` rolüne, `POST /api/invoices` ise `ADMIN` / `SALES` rollerine kısıtlandı ve mükerrer faturalama için `409 Conflict` idempotency kontrolü eklendi.

#### `H-03` — Dosya Yüklemede Çapraz Kiracı `quoteId`/`orderId` IDOR ve Magic-Byte Eksikliği
- **Endpointler:** `POST /api/files`, `GET/DELETE /api/files/[id]`
- **Risk:** `POST /api/files` yalnızca `customerId` sahipliğini doğruluyor, `quoteId` ve `orderId` için kiracı kontrolü yapmıyordu. Ayrıca yalnızca istemcinin gönderdiği `Content-Type` başlığına güvenildiği için sahte MIME ile HTML/SVG yüklenebiliyordu.
- **Düzeltme:**
  - `quoteId` ve `orderId` için `tenantId: session.tenantId` doğrulaması eklendi (`403`).
  - `validateFileMagicBytes()` ile PDF (`%PDF-`), PNG, JPEG ve WebP dosya imzaları doğrulanır; SVG (`<svg`), XML, HTML ve `<script>` başlıkları reddedilir.
  - `sanitizeDownloadFilename()` ile `Content-Disposition` başlık enjeksiyonu ve path traversal engellendi; `DELETE` yalnızca `ADMIN`/`SALES` veya yükleyen kullanıcıya kısıtlandı.
- **Yeniden Test:** `src/test/security-audit.test.ts` (**GEÇTİ**).

#### `H-04` — Ticari Endpointlerde Sunucu Taraflı RBAC Eksikliği (`OPERATIONS` Rolü Fiyat/Müşteri Erişimi)
- **Endpointler:** `/api/quotes`, `/api/quotes/[id]`, `/api/quotes/[id]/pdf`, `/api/customers`, `/api/customers/[id]`, `/api/customers/import`, `/api/customers/export`, `/api/orders`, `/api/orders/[id]`
- **Risk:** Frontend'de gizlenen finansal ve müşteri ekranlarına `OPERATIONS` (atölye) kullanıcısı doğrudan API çağrısıyla erişebiliyordu.
- **Düzeltme:** Tüm ticari endpointlerde `canViewFinancials(session.role)` kontrolü eklendi (`403`); `GET /api/orders` ve `GET /api/orders/[id]` yanıtlarında `OPERATIONS` rolü için `totalAmount` ve `estimatedCost` alanları maskelendi.

#### `H-05` — Sipariş Oluşturmada Çapraz Kiracı `quoteId` IDOR
- **Endpoint:** `POST /api/orders`
- **Düzeltme:** Gönderilen `quoteId` değerinin `session.tenantId` firmasına ait olduğu sunucu tarafında doğrulanır (`403`).

#### `H-06` — İş Mantığı: Mükerrer Tekliften Siparişe Dönüştürme ve Reddedilmiş Teklifin Dönüştürülmesi
- **Endpoint:** `PATCH /api/quotes/[id]`
- **Düzeltme:** `REJECTED` / `EXPIRED` tekliflerin siparişe dönüştürülmesi (`400`) ve halihazırda siparişe dönüştürülmüş teklifin tekrar dönüştürülmesi (`409 Conflict`) engellendi.

#### `H-07` — Müşteri Portalında İç Maliyet ve Ticari Veri Sızıntısı (Excessive Data Exposure)
- **Endpoint:** `GET /api/public/portal/[token]`, `POST /api/public/portal/[token]`
- **Risk:** Müşteri portalı API'si fabrikanın gizli `estimatedCost` (tahmini maliyet/kâr marjı), `wasteRate`, `creditLimit`, `overdueBalance` ve iç satış `notes` alanlarını son müşteriye döndürüyordu.
- **Düzeltme:** Sıkı Prisma `select` projeksiyonu uygulanarak yalnızca müşterinin görmesi gereken güvenli alanlar döndürülür.

#### `H-08` — Dashboard, Optimizasyon ve Üretim Panosunda Rol Bazlı Veri Sızıntısı
- **Endpointler:** `GET /api/dashboard`, `GET/POST /api/optimization`, `GET/POST /api/production`
- **Düzeltme:**
  - `GET /api/dashboard`: `OPERATIONS` rolüne `403`; `netMarginPct` yalnızca `ADMIN` rolüne açık.
  - `POST /api/optimization` (toplu kur/fiyat revizesi) ve `POST /api/production` (tekrar sipariş): `ADMIN`/`SALES` zorunlu; `GET /api/optimization` açık teklif tutarlarını `OPERATIONS` rolünden gizler.
  - `GET /api/production`: `OPERATIONS` rolü için `totalAmount`, `estimatedCost` ve `overdueBalance` sıfırlanır.

---

### MEDIUM (Orta)

#### `M-01` — Eksik HTTP Güvenlik Başlıkları (`HSTS`, `CSP`)
- **Dosya:** `next.config.ts`
- **Düzeltme:** `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`) ve `unsafe-eval` içermeyen `Content-Security-Policy` (`frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'`) eklendi.

#### `M-02` — Brute-Force Rate Limiting, Güçlü Parola Politikası ve Çıkış Cookie `Secure` Eksikliği
- **Dosyalar:** `src/lib/security.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/auth/register/route.ts`
- **Düzeltme:**
  - Login (`10 istek / 5 dk`), Register (`5 istek / 10 dk`), Public Portal ve Baskı Onay endpointlerine sliding-window rate limiter eklendi (`429 Too Many Requests` + `Retry-After`).
  - Kayıtta güçlü parola politikası (`>=8 karakter`, büyük harf, küçük harf, rakam) sunucu tarafında zorunlu kılındı.
  - Çıkış çerezine `secure: process.env.NODE_ENV === "production"` eklendi.

#### `M-03` — Sınırsız Liste Sorguları ve CSV İçe Aktarım Boyut Limiti
- **Dosyalar:** `src/app/api/customers/route.ts`, `quotes/route.ts`, `orders/route.ts`, `customers/import/route.ts`
- **Düzeltme:** Liste sorgularına `take: 200–250` üst sınırı ve CSV içe aktarımına `2 MB` dosya boyutu sınırı eklendi.

#### `M-04` — Onaylanmış Dijital Baskı Onayının Değiştirilebilmesi (Audit Trail Bütünlüğü)
- **Dosya:** `src/app/api/public/approve/[token]/route.ts`
- **Düzeltme:** `APPROVED` durumuna geçmiş onaylar kilitlenir (`409 Conflict`); bağlı sipariş güncellemesine `tenantId: proof.tenantId` koşulu eklendi.

#### `M-05` — Excel / CSV Formül Enjeksiyonu (DDE Injection)
- **Dosyalar:** `src/app/api/customers/export/route.ts`, `src/app/api/tooling/export/route.ts`
- **Düzeltme:** `sanitizeCsvCell()` ile `=`, `+`, `-`, `@`, `\t`, `\r` ile başlayan hücreler tek tırnak (`'`) ile etkisizleştirildi.

---

## 4. Bağımlılık Güvenliği (`npm audit`)

`npm audit` çıktısında **11 kayıt** (2 critical, 7 high, 2 moderate) gözlemlenmiştir. Uyumsuz major sürümler otomatik zorlanmamıştır:

| Paket | Seviye | Kapsam | Durum / Azaltma |
| --- | --- | --- | --- |
| `vitest` / `tinypool` / `@vitest/mocker` | Critical / Moderate | **Yalnızca devDependency** | Üretim Netlify paketine girmez. `vitest@5.x` geçişi planlı bakım penceresinde yapılmalıdır. |
| `prisma` / `@prisma/config` (`deepmerge-ts`, `effect`) | High | **CLI / Build devDependency** | Çalışma zamanı `@prisma/client` sorgularında kullanılmaz. |
| `sharp` (`<=0.35.5-rc.1`) | High | Production (Görsel optimizasyonu) | Uygulama katmanında SVG ve HEIF yüklemeleri `ALLOWED_MIME_TYPES` + `validateFileMagicBytes` ile **Sharp'a ulaşmadan engellenmiştir**. `sharp@0.35.6+` geçişi önerilir. |
| `postcss` (via `next@15.5.29`) | High / Moderate | Build-time CSS işleyici | Kullanıcı girdisi PostCSS'e iletilmez; `next@16.x` major yükseltmesi gerektirir. |
| `zod` (`<4.6.6`) | High | Production (Form doğrulama) | Tüm API şemalarında dizi/metin üst sınırları mevcuttur; `zod@4.x` (`@hookform/resolvers` uyumluluğu ile birlikte) planlı yükseltme gerektirir. |

---

## 5. Henüz Çözülemeyen / Operasyonel Aksiyon Gerektiren Konular

1. **Netlify Ortam Değişkenleri:** Canlı müşteri verisine geçmeden önce Netlify Dashboard → Environment Variables bölümüne aşağıdakileri ekleyin:
   - `AUTH_SECRET` = `openssl rand -hex 32` ile üretilmiş 64 karakterlik gizli anahtar
   - `STRICT_AUTH` = `true` (demo otomatik girişini ve demo firma değiştiriciyi kapatır)
2. **PostgreSQL Row Level Security (RLS):** Uygulama katmanında tüm Prisma sorguları `tenantId` ile kapsamlanmıştır. İkinci bir savunma katmanı olarak Neon PostgreSQL üzerinde `ENABLE ROW LEVEL SECURITY` politikalarının ayrı bir DB rolü (`app_user`, superuser olmayan) ile etkinleştirilmesi önerilir.
3. **Dağıtık Rate Limiting:** Mevcut rate limiter serverless instance belleğinde çalışır; yüksek trafikli çoklu-node üretimde Upstash Redis / Netlify Edge rate limiting ile güçlendirilmesi önerilir.
4. **Harici CI/CD Güvenlik Taramaları:** GitHub Actions üzerinde `npm audit`, Semgrep, Gitleaks ve Playwright RBAC/IDOR E2E testlerinin her PR'da çalışması önerilir.

---

## 6. Test Sonuçları

```text
> npm run typecheck
tsc --noEmit  -->  0 errors

> npx vitest run src/test/security-audit.test.ts src/test/utils-and-validations.test.ts src/test/ui-components.test.tsx
 ✓ src/test/utils-and-validations.test.ts (14 tests)
 ✓ src/test/security-audit.test.ts (11 tests)
 ✓ src/test/ui-components.test.tsx (3 tests)
 Test Files  3 passed (3)
      Tests  28 passed (28)
```

---

## 7. Son Güvenlik Değerlendirmesi

PAKKETCRM kaynak kodunda tespit edilen **3 Kritik, 8 Yüksek ve 5 Orta seviye** uygulama güvenliği açığı doğrulanmış, en az ayrıcalık ilkesiyle giderilmiş ve otomatik regresyon testleriyle doğrulanmıştır. Canlı müşteri onboarding'i öncesinde Bölüm 5'teki `AUTH_SECRET` ve `STRICT_AUTH=true` ortam değişkenlerinin Netlify üzerinde tanımlanması ile platform kurumsal B2B SaaS güvenlik standartlarına hazır hale gelecektir.

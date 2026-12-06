export type Locale = "tr" | "en" | "de";

export const LOCALE_META: Record<Locale, { code: string; label: string }> = {
  tr: { code: "TR", label: "Türkçe" },
  en: { code: "EN", label: "English" },
  de: { code: "DE", label: "Deutsch" },
};

export interface Dictionary {
  nav: {
    dashboard: string;
    customers: string;
    calculator: string;
    quotes: string;
    orders: string;
    production: string;
    optimization: string;
    approvals: string;
    tooling: string;
    inventory: string;
    files: string;
    settings: string;
    searchPlaceholder: string;
    isolatedWorkspace: string;
    activeTenant: string;
    switchRole: string;
    newCompany: string;
    logout: string;
    mobilePanel: string;
    mobileProd: string;
    mobileQuotes: string;
    mobileMenu: string;
    quickActionsTitle: string;
    quickActionsSub: string;
    allModules: string;
    newCustomer: string;
    newQuote: string;
    newOrder: string;
    themeSwitch: string;
    offlineBanner: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    newQuote: string;
    newOrder: string;
    totalRevenue: string;
    activeOrders: string;
    conversionRate: string;
    activeCustomers: string;
    profitabilityTitle: string;
    profitabilitySub: string;
    netMargin: string;
    avgWaste: string;
    pendingProofs: string;
    overdueSamples: string;
    reorderTitle: string;
    reorderSub: string;
    riskTitle: string;
    riskSub: string;
    monthlySales: string;
    quoteConversion: string;
    orderStatuses: string;
    customerAcquisition: string;
    categoryDist: string;
    recentOrders: string;
    recentQuotes: string;
    viewAll: string;
  };
  auth: {
    loginBadge: string;
    registerBadge: string;
    backHome: string;
    leftHeadline: string;
    leftSub: string;
    testimonial: string;
    loginTitle: string;
    loginSub: string;
    registerTitle: string;
    registerSub: string;
  };
  landing: {
    badge: string;
    navModules: string;
    navRoi: string;
    navWorkflow: string;
    navPricing: string;
    navPortal: string;
    loginBtn: string;
    openPanelBtn: string;
    heroPill: string;
    heroTitle1: string;
    heroTitleAccent: string;
    heroSubtitle: string;
    heroCtaPrimary: string;
    heroCtaSecondary: string;
    trust1: string;
    trust2: string;
    trust3: string;
    problemEyebrow: string;
    problemTitle: string;
    problemOldTitle: string;
    problemNewTitle: string;
    oldPoints: string[];
    newPoints: string[];
    roiEyebrow: string;
    roiTitle: string;
    roiSub: string;
    roiSpendLabel: string;
    roiOrdersLabel: string;
    roiMonthlySave: string;
    roiYearlySave: string;
    roiHoursSaved: string;
    roiCta: string;
    modulesEyebrow: string;
    modulesTitle: string;
    modulesSub: string;
    openModule: string;
    features: Array<{ title: string; desc: string; tag: string; href: string }>;
    workflowEyebrow: string;
    workflowTitle: string;
    workflowSteps: Array<{ step: string; title: string; desc: string }>;
    pricingEyebrow: string;
    pricingTitle: string;
    popularBadge: string;
    startDemo: string;
    plans: Array<{ name: string; price: string; period: string; desc: string; features: string[]; highlighted?: boolean }>;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
    finalCtaTitle: string;
    finalCtaSub: string;
    finalCtaBtn: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  tr: {
    nav: {
      dashboard: "Dashboard",
      customers: "Müşteriler",
      calculator: "3D & Maliyet",
      quotes: "Teklifler",
      orders: "Siparişler",
      production: "Üretim Panosu",
      optimization: "Fabrika Zekâsı",
      approvals: "Baskı Onay & Numune",
      tooling: "Bıçak & Klişe",
      inventory: "Hammadde Stok",
      files: "Dosyalar",
      settings: "Ayarlar & E-Fatura",
      searchPlaceholder: "Ara veya komuta git...",
      isolatedWorkspace: "İzole firma çalışma alanı",
      activeTenant: "Aktif Firma (Multi-Tenant)",
      switchRole: "Rol Değiştir / Giriş",
      newCompany: "Yeni Firma Kaydı",
      logout: "Çıkış Yap",
      mobilePanel: "Panel",
      mobileProd: "Üretim",
      mobileQuotes: "Teklifler",
      mobileMenu: "Menü",
      quickActionsTitle: "Hızlı İşlemler & Tüm Modüller",
      quickActionsSub: "PAKKETCRM mobil kontrol merkezi",
      allModules: "Tüm Modüller",
      newCustomer: "Yeni Müşteri",
      newQuote: "Yeni Teklif",
      newOrder: "Yeni Sipariş",
      themeSwitch: "Açık / Koyu Tema",
      offlineBanner: "İnternet bağlantısı kesildi. Çevrimdışı moddasınız.",
    },
    dashboard: {
      title: "Yönetici Özeti & Raporlar",
      subtitle: "Satış performansı, teklif dönüşümü ve ambalaj üretim metrikleri.",
      newQuote: "Yeni Teklif",
      newOrder: "Yeni Sipariş",
      totalRevenue: "Toplam Satış Hacmi",
      activeOrders: "Aktif Siparişler",
      conversionRate: "Teklif Dönüşüm Oranı",
      activeCustomers: "Aktif Müşteriler",
      profitabilityTitle: "Kârlılık & Üretim Kalitesi",
      profitabilitySub: "Tahmini net kâr marjı, fire ve bekleyen onaylar",
      netMargin: "Net Kâr Marjı",
      avgWaste: "Ort. Üretim Firesi",
      pendingProofs: "Bekleyen Baskı Onayı",
      overdueSamples: "Geciken Numune Takibi",
      reorderTitle: "Tekrar Sipariş Hatırlatıcısı",
      reorderSub: "Sipariş periyodu yaklaşan aktif müşteriler",
      riskTitle: "Vadesi Geçmiş Riskli Hesaplar",
      riskSub: "Yeni sipariş öncesi tahsilat kontrolü gereken firmalar",
      monthlySales: "Aylık Satış Grafiği",
      quoteConversion: "Teklif Dönüşüm Oranı",
      orderStatuses: "Sipariş Durumları",
      customerAcquisition: "Müşteri Kazanım Grafiği",
      categoryDist: "Ürün Kategorisi Dağılımı",
      recentOrders: "Son Siparişler",
      recentQuotes: "Son Teklifler",
      viewAll: "Tümü",
    },
    auth: {
      loginBadge: "Güvenli Giriş",
      registerBadge: "14 Gün Ücretsiz",
      backHome: "Ana Sayfaya Dön",
      leftHeadline: "Tekliften Bıçak İzine, Baskıdan Sevkiyata Tek Merkez.",
      leftSub:
        "Oluklu koli, karton kutu, esnek ambalaj ve etiket üreticileri için kademeli PDF teklif, 3D kutu & FEFCO bıçak izi, dijital baskı onayı ve 7 istasyonlu üretim kontrolü.",
      testimonial:
        "Teklif hazırlama süremiz 20 dakikadan 2 dakikaya indi. Dijital baskı onayı sayesinde son 6 ayda sıfır hatalı baskı yaşadık.",
      loginTitle: "Hesabınıza Giriş Yapın",
      loginSub: "Kurumsal e-posta ve şifrenizle oturum açın veya tek dokunuşla demo rolleri test edin.",
      registerTitle: "Firma Hesabı Oluştur",
      registerSub: "Kredi kartı gerekmez. Çok kiracılı izole veritabanınız anında hazırlanır.",
    },
    landing: {
      badge: "Ambalaj SaaS",
      navModules: "Modüller",
      navRoi: "Tasarruf Hesapla",
      navWorkflow: "Üretim Akışı",
      navPricing: "Planlar",
      navPortal: "Müşteri Portalı",
      loginBtn: "Giriş Yap",
      openPanelBtn: "Canlı Panele Gir",
      heroPill: "Oluklu Koli, Karton Kutu, Esnek Ambalaj & Etiket Üreticileri İçin",
      heroTitle1: "Trim Firenizi Düşürün, Teklifi 2 Dakikaya İndirin,",
      heroTitleAccent: "Hatalı Baskıyı Sıfırlayın.",
      heroSubtitle:
        "Excel karmaşası ve genel amaçlı CRM'ler ambalaj fabrikasına göre değildir. PAKKETCRM; 3D kutu & FEFCO bıçak izi, bobin trim optimizasyonu, kur kâr koruma, dijital baskı onayı ve QR atölye takibini tek platformda birleştirir.",
      heroCtaPrimary: "Canlı CRM Panelini Aç",
      heroCtaSecondary: "3D Kutu & Maliyet Hesapla",
      trust1: "PostgreSQL Çok Kiracılı İzolasyon",
      trust2: "Mobil PWA & Atölye Tablet Uyumlu",
      trust3: "Türkçe · English · Deutsch",
      problemEyebrow: "Neden PAKKETCRM?",
      problemTitle: "Ambalaj Fabrikaları Neden Kâr Kaybediyor?",
      problemOldTitle: "Eski Yöntem (Excel + WhatsApp + Genel CRM)",
      problemNewTitle: "PAKKETCRM ile Dijital Ambalaj Fabrikası",
      oldPoints: [
        "Manuel bobin/tabaka kesiminde %11–14 kenar (trim) kâğıt firesi",
        "Döviz/kâğıt zammı gelince zarar yazan eski açık teklifler",
        "WhatsApp'ta kaybolan baskı onayları yüzünden çöpe giden baskılar",
        "Depoda unutulan bıçaklar, belirsiz terminler ve kaçan tekrar siparişler",
      ],
      newPoints: [
        "Otomatik Bobin Kombine & Trim Optimizasyonu ile %3–5 fire tasarrufu",
        "Kur & Kâğıt Kâr Koruma Motoru ile riskli tekliflere tek tıkla revize",
        "Zaman damgalı Müşteri Dijital Baskı Onay Portalı ile sıfır hatalı baskı",
        "QR Kodlu İş Emri, raf konumlu Bıçak Arşivi ve otomatik Tekrar Sipariş alarmı",
      ],
      roiEyebrow: "Canlı Yatırım Getirisi (ROI)",
      roiTitle: "Fabrikanız PAKKETCRM ile Ayda Ne Kadar Kazanır?",
      roiSub: "Aylık kâğıt/hammadde harcamanızı kaydırın, tahmini trim firesi ve zaman tasarrufunu anında görün.",
      roiSpendLabel: "Aylık Kâğıt / Bobin Harcaması",
      roiOrdersLabel: "Aylık Teklif & Sipariş Adedi",
      roiMonthlySave: "Tahmini Aylık Tasarruf",
      roiYearlySave: "Yıllık Net Kazanç",
      roiHoursSaved: "Ekip Zaman Tasarrufu",
      roiCta: "Canlı Panelde Hemen Dene",
      modulesEyebrow: "Emsalsiz Sektör Modülleri",
      modulesTitle: "Ambalaj Üreticisinin İhtiyaç Duyduğu Her Şey Tek Çatıda",
      modulesSub: "Herhangi bir karta tıklayarak çalışan canlı modülü doğrudan test edin.",
      openModule: "Canlı Modülü Aç",
      features: [
        {
          title: "3D Kutu & 2D FEFCO Bıçak İzi + Maliyet",
          desc: "Ölçü girin, 3D dönen kutu ve 2D vektör kesim çizimini (SVG) anında görün; 70×100 tabaka yerleşiminden otomatik maliyet çıkarın.",
          tag: "3D & FEFCO",
          href: "/calculator",
        },
        {
          title: "Fabrika Zekâsı: Trim, Kur, OEE & Palet",
          desc: "Bobin kenar firesini düşürün, kur artışında açık teklifleri tek tıkla revize edin, Euro Palet & 13.6m Tır doluluğunu hesaplayın.",
          tag: "Kâr Motoru",
          href: "/optimization",
        },
        {
          title: "Kademeli Tiraj & Kurumsal PDF Teklif",
          desc: "3 farklı tiraj seçeneği, bıçak/klişe bedeli ve tekrar siparişte otomatik kalıp muafiyeti ile saniyeler içinde profesyonel PDF.",
          tag: "Satış & PDF",
          href: "/quotes",
        },
        {
          title: "7 İstasyonlu Üretim & QR İş Emri",
          desc: "Grafik onayından sevkiyata canlı atölye panosu, kısmi sevkiyat (±%10), fire kaydı ve telefondan okutulan QR iş emri fişi.",
          tag: "Atölye & QR",
          href: "/production",
        },
        {
          title: "Dijital Baskı Onayı & Numune Takibi",
          desc: "Müşteriye WhatsApp'tan tek tıkla onay linki gönderin; zaman damgalı onay alındığında iş otomatik üretime geçsin.",
          tag: "Sıfır Hata",
          href: "/approvals",
        },
        {
          title: "Self-Servis Müşteri Portalı & Bıçak Arşivi",
          desc: "Müşterileriniz kendi siparişlerini takip edip tek tıkla tekrar sipariş versin; tüm bıçak/klişeler raf koduyla arşivlensin.",
          tag: "Tekrar Sipariş",
          href: "/portal/demo-bozkurt-portal",
        },
      ],
      workflowEyebrow: "Uçtan Uca Süreç",
      workflowTitle: "Satıştan Sevkiyata Kopukluk Olmayan 4 Adım",
      workflowSteps: [
        { step: "01", title: "3D Ölçü & Kademeli PDF", desc: "Tabaka yerleşimi, 3D kutu ve 3 kademeli fiyatla 2 dakikada kurumsal teklif gönderin." },
        { step: "02", title: "Numune & Dijital Onay", desc: "Kesim numunesini takip edin, zaman damgalı dijital baskı onayıyla riski sıfırlayın." },
        { step: "03", title: "Trim & 7 İstasyon Üretim", desc: "Bobin kombine ile fireyi düşürün, QR iş emriyle atölyeyi anlık izleyin." },
        { step: "04", title: "Palet, E-Fatura & Tekrar", desc: "Euro Palet/Tır hesabını yapın, kısmi sevk edin, periyot gelince tek tıkla tekrar sipariş alın." },
      ],
      pricingEyebrow: "Şeffaf SaaS Paketleri",
      pricingTitle: "İlk Ayda Kendi Maliyetinin 10 Katını Çıkaran Planlar",
      popularBadge: "En Popüler",
      startDemo: "14 Gün Ücretsiz Başla",
      plans: [
        {
          name: "Atölye",
          price: "2.900 ₺",
          period: "/ ay",
          desc: "Karton kutu ve etiket atölyeleri için temel CRM & teklif paketi.",
          features: ["5 kullanıcıya kadar", "3D Kutu & Kademeli PDF Teklif", "Bıçak & Klişe Raf Arşivi", "Excel İçe/Dışa Aktarım & Mobil PWA"],
        },
        {
          name: "Fabrika",
          price: "6.400 ₺",
          period: "/ ay",
          desc: "Oluklu koli, kutu ve esnek ambalaj tesisleri için tam paket.",
          features: ["20 kullanıcı + Atölye RBAC Rolü", "Fabrika Zekâsı (Trim, Kur, OEE, Palet)", "7 İstasyonlu Üretim & QR İş Emri PDF", "Dijital Baskı Onayı & Müşteri Portalı", "Hammadde Stok & E-Fatura Kuyruğu"],
          highlighted: true,
        },
        {
          name: "Kurumsal Grup",
          price: "Özel",
          period: "teklif",
          desc: "Çoklu tesis ve ihracatçı ambalaj grupları için özel kurulum.",
          features: ["Sınırsız kullanıcı & çoklu firma", "Logo / Mikro / Paraşüt ERP bağlantısı", "Özel alan adlı Müşteri Portalı", "Yerinde kurulum & 7/24 SLA"],
        },
      ],
      faqTitle: "Fabrika Sahiplerinin En Sık Sorduğu Sorular",
      faqs: [
        { q: "Mevcut Excel müşteri ve bıçak listelerimizi taşımak zor mu?", a: "Hayır. Müşteriler ve Bıçak Arşivi ekranlarından Türkçe Excel/CSV dosyalarınızı 10 saniyede içeri aktarabilirsiniz." },
        { q: "Atölyedeki ustalar fiyatları veya kâr marjımızı görebilir mi?", a: "Hayır. RBAC rol sistemi sayesinde Atölye (OPERATIONS) hesabı yalnızca üretim istasyonlarını, ölçüleri, bıçak rafını ve QR iş emirlerini görür." },
        { q: "Verilerimiz başka firmalarla karışır mı?", a: "Asla. Her firma çok kiracılı (multi-tenant) mimaride kendi izole veri alanında ve şifreli oturumlarla çalışır." },
      ],
      finalCtaTitle: "Ambalaj Fabrikanızı Bugün Dijitalleştirin",
      finalCtaSub: "14 gün ücretsiz deneyin veya canlı demo panelini hemen açıp 3D kutu, trim optimizasyonu ve kurumsal PDF teklifi kendiniz test edin.",
      finalCtaBtn: "Canlı Paneli Hemen Aç",
    },
  },
  en: {
    nav: {
      dashboard: "Dashboard",
      customers: "Customers",
      calculator: "3D & Costing",
      quotes: "Quotes",
      orders: "Orders",
      production: "Production Board",
      optimization: "Factory AI",
      approvals: "Proofs & Samples",
      tooling: "Dies & Plates",
      inventory: "Raw Materials",
      files: "Files",
      settings: "Settings & Billing",
      searchPlaceholder: "Search or jump to command...",
      isolatedWorkspace: "Isolated company workspace",
      activeTenant: "Active Company (Multi-Tenant)",
      switchRole: "Switch Role / Sign In",
      newCompany: "Register New Company",
      logout: "Sign Out",
      mobilePanel: "Home",
      mobileProd: "Floor",
      mobileQuotes: "Quotes",
      mobileMenu: "Menu",
      quickActionsTitle: "Quick Actions & All Modules",
      quickActionsSub: "PAKKETCRM mobile control center",
      allModules: "All Modules",
      newCustomer: "New Customer",
      newQuote: "New Quote",
      newOrder: "New Order",
      themeSwitch: "Light / Dark Theme",
      offlineBanner: "You are offline. Changes will resume once reconnected.",
    },
    dashboard: {
      title: "Executive Overview & Analytics",
      subtitle: "Sales velocity, quote conversion, and packaging production KPIs.",
      newQuote: "New Quote",
      newOrder: "New Order",
      totalRevenue: "Total Revenue",
      activeOrders: "Active Orders",
      conversionRate: "Quote Conversion",
      activeCustomers: "Active Customers",
      profitabilityTitle: "Profitability & Quality",
      profitabilitySub: "Estimated net margin, production waste & pending approvals",
      netMargin: "Net Margin",
      avgWaste: "Avg. Waste Rate",
      pendingProofs: "Pending Print Proofs",
      overdueSamples: "Overdue Sample Follow-ups",
      reorderTitle: "Re-Order Reminders",
      reorderSub: "Active customers approaching their reorder cycle",
      riskTitle: "Overdue Risk Accounts",
      riskSub: "Accounts requiring credit review before production",
      monthlySales: "Monthly Sales",
      quoteConversion: "Quote Conversion Rate",
      orderStatuses: "Order Statuses",
      customerAcquisition: "Customer Acquisition",
      categoryDist: "Revenue by Category",
      recentOrders: "Recent Orders",
      recentQuotes: "Recent Quotes",
      viewAll: "View All",
    },
    auth: {
      loginBadge: "Secure Sign In",
      registerBadge: "14-Day Free Trial",
      backHome: "Back to Home",
      leftHeadline: "From Die-Line to Delivery — One Platform for Packaging.",
      leftSub:
        "Purpose-built for corrugated box, folding carton, flexible packaging, and label manufacturers: 3D FEFCO previews, deckle optimization, digital print sign-offs, and 7-station production.",
      testimonial:
        "Our quoting time dropped from 20 minutes to 2 minutes, and digital print approvals eliminated misprints completely over the last 6 months.",
      loginTitle: "Sign In to Your Workspace",
      loginSub: "Use your corporate credentials or test RBAC roles in one click below.",
      registerTitle: "Create Company Account",
      registerSub: "No credit card required. Your isolated multi-tenant workspace is ready instantly.",
    },
    landing: {
      badge: "Packaging SaaS",
      navModules: "Modules",
      navRoi: "ROI Calculator",
      navWorkflow: "Workflow",
      navPricing: "Pricing",
      navPortal: "Client Portal",
      loginBtn: "Sign In",
      openPanelBtn: "Launch Live App",
      heroPill: "Built for Corrugated Box, Folding Carton, Flexible & Label Plants",
      heroTitle1: "Cut Trim Waste, Quote in 2 Minutes,",
      heroTitleAccent: "Eliminate Misprints.",
      heroSubtitle:
        "Spreadsheets and generic CRMs leak margin on every box order. PAKKETCRM unifies 3D FEFCO die-lines, roll deckle optimization, FX margin protection, digital print sign-off, and QR shop-floor tracking.",
      heroCtaPrimary: "Open Live CRM Dashboard",
      heroCtaSecondary: "Try 3D Box & Costing",
      trust1: "Isolated Multi-Tenant PostgreSQL",
      trust2: "Mobile PWA & Shop-Floor Tablet Ready",
      trust3: "Türkçe · English · Deutsch",
      problemEyebrow: "Why PAKKETCRM?",
      problemTitle: "Where Packaging Plants Silently Lose Margin",
      problemOldTitle: "Legacy Workflow (Excel + WhatsApp + Generic CRM)",
      problemNewTitle: "Modern Plant with PAKKETCRM",
      oldPoints: [
        "11–14% side-trim paper waste from manual roll/sheet combinations",
        "Open quotes turning unprofitable when FX or paper ton prices spike",
        "Costly print errors caused by lost approvals in chat threads",
        "Missing cutting dies, unrealistic lead times, and missed re-orders",
      ],
      newPoints: [
        "Automated Deckle & Trim Optimizer cuts paper waste by 3–5% immediately",
        "FX & Paper Margin Shield reprices at-risk open quotes in one click",
        "Timestamped Digital Print Approval Portal eliminates misprints",
        "QR Work Order PDFs, Die Shelf Archive & Automated Re-Order Alerts",
      ],
      roiEyebrow: "Interactive ROI Calculator",
      roiTitle: "Calculate Your Plant's Monthly Savings",
      roiSub: "Adjust your monthly paper spend and order volume to estimate real trim waste & quoting time savings.",
      roiSpendLabel: "Monthly Paper / Roll Spend",
      roiOrdersLabel: "Monthly Quotes & Orders",
      roiMonthlySave: "Estimated Monthly Savings",
      roiYearlySave: "Annual Net Impact",
      roiHoursSaved: "Team Time Saved",
      roiCta: "Test Live Platform Now",
      modulesEyebrow: "Industry-First Modules",
      modulesTitle: "Everything a Packaging Manufacturer Needs in One Suite",
      modulesSub: "Click any module below to explore the live interactive workspace.",
      openModule: "Open Live Module",
      features: [
        {
          title: "3D Box, 2D FEFCO Die-Line & Costing",
          desc: "Enter dimensions to preview a rotating 3D box, download 2D vector die-lines (SVG), and compute 70×100 sheet layout costs.",
          tag: "3D & FEFCO",
          href: "/calculator",
        },
        {
          title: "Factory AI: Deckle, FX Shield, OEE & Pallet",
          desc: "Minimize master roll trim waste, protect open quote margins against FX spikes, and calculate Euro Pallet & TIR truck loads.",
          tag: "Profit Engine",
          href: "/optimization",
        },
        {
          title: "Tiered Volume Quotes & Corporate PDF",
          desc: "Generate 3-tier volume quotes with tooling fees and automatic repeat-order waivers as crisp branded PDFs in seconds.",
          tag: "Sales & PDF",
          href: "/quotes",
        },
        {
          title: "7-Station Production Board & QR Work Orders",
          desc: "Track jobs from artwork to dispatch, log ±10% partial shipments and waste %, and print scannable QR shop-floor tickets.",
          tag: "Shop Floor",
          href: "/production",
        },
        {
          title: "Digital Print Sign-Off & Sample Tracking",
          desc: "Send 1-click customer approval links via WhatsApp or email; approved artwork automatically advances production.",
          tag: "Zero Misprints",
          href: "/approvals",
        },
        {
          title: "Self-Service Client Portal & Die Archive",
          desc: "Let customers track deliveries and place 1-click repeat orders while every cutting die is tracked by shelf code.",
          tag: "Re-Orders",
          href: "/portal/demo-bozkurt-portal",
        },
      ],
      workflowEyebrow: "End-to-End Flow",
      workflowTitle: "4 Seamless Steps from Inquiry to Repeat Order",
      workflowSteps: [
        { step: "01", title: "3D Spec & Tiered PDF", desc: "Calculate sheet yield, preview 3D box, and send 3-tier PDF quotes in 2 minutes." },
        { step: "02", title: "Sample & Digital Sign-Off", desc: "Track mock-ups and lock timestamped print approvals before plates are made." },
        { step: "03", title: "Trim & 7-Station Floor", desc: "Combine roll widths to cut waste and track every station via QR tickets." },
        { step: "04", title: "Pallet, E-Invoice & Re-Order", desc: "Load Euro Pallets, bill delivered jobs, and trigger automated repeat orders." },
      ],
      pricingEyebrow: "Transparent SaaS Plans",
      pricingTitle: "Pays for Itself 10× Over in Month One",
      popularBadge: "Most Popular",
      startDemo: "Start 14-Day Free Trial",
      plans: [
        {
          name: "Workshop",
          price: "€79",
          period: "/ mo",
          desc: "Essential CRM & quoting suite for growing box and label workshops.",
          features: ["Up to 5 team users", "3D Box & Tiered PDF Quoting", "Die & Plate Shelf Archive", "Excel Import/Export & Mobile PWA"],
        },
        {
          name: "Factory",
          price: "€179",
          period: "/ mo",
          desc: "Complete operations platform for corrugated, carton & flexible plants.",
          features: ["20 users + Shop-Floor RBAC", "Factory AI (Deckle, FX, OEE, Pallet)", "7-Station Board & QR Work Orders", "Digital Print Approval & Client Portal", "Raw Material Stock & E-Invoicing"],
          highlighted: true,
        },
        {
          name: "Enterprise Group",
          price: "Custom",
          period: "pricing",
          desc: "Multi-plant deployment with custom ERP & accounting integrations.",
          features: ["Unlimited users & multi-tenant sites", "Custom ERP / Accounting sync", "White-label Customer Portal", "Dedicated onboarding & 24/7 SLA"],
        },
      ],
      faqTitle: "Frequently Asked Questions",
      faqs: [
        { q: "Can we migrate our existing Excel customer and die lists?", a: "Yes. Import your existing CSV/Excel lists directly inside Customers and Die Archive in seconds." },
        { q: "Can shop-floor operators see our pricing or profit margins?", a: "Never. The OPERATIONS role restricts access strictly to production stations, specs, die shelves, and QR work orders." },
        { q: "Is our commercial data isolated from other companies?", a: "100%. Every tenant operates in strict multi-tenant isolation backed by encrypted HTTP-only sessions." },
      ],
      finalCtaTitle: "Ready to Modernize Your Packaging Plant?",
      finalCtaSub: "Start your 14-day free trial or jump straight into the live demo to test 3D FEFCO previews, deckle optimization, and corporate PDFs.",
      finalCtaBtn: "Launch Live Dashboard",
    },
  },
  de: {
    nav: {
      dashboard: "Dashboard",
      customers: "Kunden",
      calculator: "3D & Kalkulation",
      quotes: "Angebote",
      orders: "Aufträge",
      production: "Produktion",
      optimization: "Werksintelligenz",
      approvals: "Druckfreigabe",
      tooling: "Stanzformen",
      inventory: "Rohstoffe",
      files: "Dateien",
      settings: "Einstellungen",
      searchPlaceholder: "Suchen oder Befehl öffnen...",
      isolatedWorkspace: "Isolierter Firmenbereich",
      activeTenant: "Aktives Werk (Multi-Tenant)",
      switchRole: "Rolle wechseln / Login",
      newCompany: "Neue Firma registrieren",
      logout: "Abmelden",
      mobilePanel: "Start",
      mobileProd: "Werk",
      mobileQuotes: "Angebote",
      mobileMenu: "Menü",
      quickActionsTitle: "Schnellaktionen & Alle Module",
      quickActionsSub: "PAKKETCRM mobiles Kontrollzentrum",
      allModules: "Alle Module",
      newCustomer: "Neuer Kunde",
      newQuote: "Neues Angebot",
      newOrder: "Neuer Auftrag",
      themeSwitch: "Hell- / Dunkelmodus",
      offlineBanner: "Offline-Modus aktiv. Änderungen werden bei Verbindung synchronisiert.",
    },
    dashboard: {
      title: "Management-Übersicht & Kennzahlen",
      subtitle: "Umsatzentwicklung, Angebotsquote und Verpackungsproduktion im Überblick.",
      newQuote: "Neues Angebot",
      newOrder: "Neuer Auftrag",
      totalRevenue: "Gesamtumsatz",
      activeOrders: "Aktive Aufträge",
      conversionRate: "Angebotsquote",
      activeCustomers: "Aktive Kunden",
      profitabilityTitle: "Rentabilität & Qualität",
      profitabilitySub: "Geschätzte Nettomarge, Ausschuss & offene Freigaben",
      netMargin: "Nettomarge",
      avgWaste: "Ø Ausschuss",
      pendingProofs: "Offene Druckfreigaben",
      overdueSamples: "Überfällige Muster",
      reorderTitle: "Nachbestell-Erinnerungen",
      reorderSub: "Kunden nahe am nächsten Bestellzyklus",
      riskTitle: "Überfällige Risikokonten",
      riskSub: "Kreditprüfung vor Produktionsstart empfohlen",
      monthlySales: "Monatlicher Umsatz",
      quoteConversion: "Angebots-Erfolgsquote",
      orderStatuses: "Auftragsstatus",
      customerAcquisition: "Kundengewinnung",
      categoryDist: "Umsatz nach Kategorie",
      recentOrders: "Aktuelle Aufträge",
      recentQuotes: "Aktuelle Angebote",
      viewAll: "Alle",
    },
    auth: {
      loginBadge: "Sicherer Login",
      registerBadge: "14 Tage Kostenlos",
      backHome: "Zur Startseite",
      leftHeadline: "Von der Stanzform bis zur Lieferung — Eine Plattform.",
      leftSub:
        "Speziell für Wellpappen-, Faltschachtel-, Flexibelverpackungs- und Etikettenhersteller: 3D-FEFCO-Vorschau, Rollen-Optimierung, digitale Druckfreigabe & 7-Stationen-Steuerung.",
      testimonial:
        "Unsere Angebotszeit sank von 20 auf 2 Minuten, und dank digitaler Druckfreigabe hatten wir seit 6 Monaten null Fehldrucke.",
      loginTitle: "In Ihrem Werk anmelden",
      loginSub: "Mit Ihren Zugangsdaten anmelden oder Demo-Rollen mit einem Klick testen.",
      registerTitle: "Firmenkonto erstellen",
      registerSub: "Keine Kreditkarte erforderlich. Ihr isolierter Mandant ist sofort bereit.",
    },
    landing: {
      badge: "Verpackungs-SaaS",
      navModules: "Module",
      navRoi: "ROI-Rechner",
      navWorkflow: "Ablauf",
      navPricing: "Preise",
      navPortal: "Kundenportal",
      loginBtn: "Anmelden",
      openPanelBtn: "Live-App öffnen",
      heroPill: "Für Wellpappe, Faltschachteln, Flexible Verpackungen & Etiketten",
      heroTitle1: "Randbeschnitt senken, in 2 Minuten kalkulieren,",
      heroTitleAccent: "Fehldrucke auf Null reduzieren.",
      heroSubtitle:
        "Excel-Listen und Standard-CRMs kosten Verpackungswerken täglich Marge. PAKKETCRM vereint 3D-FEFCO-Stanzformen, Rollen-Optimierung, Rohstoff-Margenschutz, digitale Druckfreigabe und QR-Fertigungsaufträge.",
      heroCtaPrimary: "Live-CRM-Dashboard öffnen",
      heroCtaSecondary: "3D-Box & Kalkulation testen",
      trust1: "Mandantenfähiges PostgreSQL",
      trust2: "Mobil-PWA & Hallen-Tablet bereit",
      trust3: "Türkçe · English · Deutsch",
      problemEyebrow: "Warum PAKKETCRM?",
      problemTitle: "Wo Verpackungshersteller täglich Marge verlieren",
      problemOldTitle: "Alter Prozess (Excel + Chat + Standard-CRM)",
      problemNewTitle: "Digitales Verpackungswerk mit PAKKETCRM",
      oldPoints: [
        "11–14 % Randbeschnitt-Ausschuss durch manuelle Rollenkombination",
        "Offene Angebote werden bei Papier- oder Kurssprüngen unrentabel",
        "Teure Fehldrucke durch unklare Freigaben per E-Mail oder Chat",
        "Gesuchte Stanzformen, ungenaue Liefertermine & verpasste Nachbestellungen",
      ],
      newPoints: [
        "Automatische Rollen- & Beschnitt-Optimierung spart sofort 3–5 % Papier",
        "Margenschutz aktualisiert gefährdete Angebote per Klick auf Tageskurs",
        "Zeitgestempelte digitale Druckfreigabe eliminiert Fehldrucke",
        "QR-Fertigungsscheine, Stanzform-Regalarchiv & Nachbestell-Automatik",
      ],
      roiEyebrow: "Live ROI-Rechner",
      roiTitle: "Wie viel spart Ihr Werk monatlich mit PAKKETCRM?",
      roiSub: "Passen Sie Ihren monatlichen Papiereinkauf an und sehen Sie sofort Ihr Einsparpotenzial.",
      roiSpendLabel: "Monatlicher Papier- / Rolleneinkauf",
      roiOrdersLabel: "Monatliche Angebote & Aufträge",
      roiMonthlySave: "Geschätzte Ersparnis / Monat",
      roiYearlySave: "Jährlicher Nettogewinn",
      roiHoursSaved: "Eingesparte Teamzeit",
      roiCta: "Jetzt Live-System testen",
      modulesEyebrow: "Branchenführende Module",
      modulesTitle: "Alles für Verpackungshersteller in einer Plattform",
      modulesSub: "Klicken Sie auf ein Modul, um es direkt im Live-System zu testen.",
      openModule: "Modul öffnen",
      features: [
        {
          title: "3D-Box, 2D-FEFCO-Stanzform & Kalkulation",
          desc: "Maße eingeben, 3D-Karton drehen, 2D-Vektor-Stanzform (SVG) laden und 70×100-Bogenkosten sofort berechnen.",
          tag: "3D & FEFCO",
          href: "/calculator",
        },
        {
          title: "Werksintelligenz: Beschnitt, Kurs, OEE & Palette",
          desc: "Rollen-Randbeschnitt minimieren, offene Angebotsmargen schützen und Europaletten- & LKW-Auslastung berechnen.",
          tag: "Ertragsmotor",
          href: "/optimization",
        },
        {
          title: "Staffelpreise & Firmen-PDF-Angebote",
          desc: "3 Mengenstaffeln, Werkzeugkosten und automatischer Wegfall bei Nachbestellungen als professionelles PDF.",
          tag: "Vertrieb & PDF",
          href: "/quotes",
        },
        {
          title: "7-Stationen-Board & QR-Fertigungsaufträge",
          desc: "Live-Status von Grafik bis Versand, Teillieferungen (±10 %), Ausschuss & QR-Code-Laufzettel für die Halle.",
          tag: "Produktion",
          href: "/production",
        },
        {
          title: "Digitale Druckfreigabe & Musterverfolgung",
          desc: "Kunden-Freigabelink per Klick versenden; nach digitaler Signatur startet die Produktion automatisch.",
          tag: "Null Fehldrucke",
          href: "/approvals",
        },
        {
          title: "Self-Service-Kundenportal & Stanzform-Archiv",
          desc: "Kunden verfolgen Lieferungen und bestellen per Klick nach; jede Stanzform ist mit Regalplatz erfasst.",
          tag: "Nachbestellung",
          href: "/portal/demo-bozkurt-portal",
        },
      ],
      workflowEyebrow: "Durchgängiger Prozess",
      workflowTitle: "4 nahtlose Schritte von der Anfrage bis zur Nachbestellung",
      workflowSteps: [
        { step: "01", title: "3D-Maß & Staffel-PDF", desc: "Bogenausnutzung berechnen und in 2 Minuten ein 3-Staffel-PDF versenden." },
        { step: "02", title: "Muster & Druckfreigabe", desc: "Muster verfolgen und rechtssichere digitale Druckfreigabe einholen." },
        { step: "03", title: "Beschnitt & 7 Stationen", desc: "Rollen optimal kombinieren und jede Maschine per QR-Ticket steuern." },
        { step: "04", title: "Palette, Rechnung & Nachkauf", desc: "Europaletten laden, fakturieren und Nachbestellungen automatisieren." },
      ],
      pricingEyebrow: "Transparente SaaS-Tarife",
      pricingTitle: "Amortisiert sich bereits im ersten Monat um das 10-Fache",
      popularBadge: "Beliebteste Wahl",
      startDemo: "14 Tage kostenlos testen",
      plans: [
        {
          name: "Werkstatt",
          price: "79 €",
          period: "/ Monat",
          desc: "CRM- & Angebots-Suite für wachsende Karton- und Etikettenbetriebe.",
          features: ["Bis zu 5 Benutzer", "3D-Box & Staffel-PDF-Angebote", "Stanzform- & Klischee-Archiv", "Excel-Import/Export & Mobile PWA"],
        },
        {
          name: "Werk",
          price: "179 €",
          period: "/ Monat",
          desc: "Komplettlösung für Wellpappen-, Faltschachtel- & Flexibelwerke.",
          features: ["20 Benutzer + Hallen-RBAC", "Werksintelligenz (Beschnitt, Kurs, OEE, Palette)", "7-Stationen-Board & QR-Laufzettel", "Digitale Druckfreigabe & Kundenportal", "Rohstofflager & E-Rechnung"],
          highlighted: true,
        },
        {
          name: "Unternehmensgruppe",
          price: "Individuell",
          period: "auf Anfrage",
          desc: "Für Standorte mit mehreren Werken und ERP-Anbindung.",
          features: ["Unbegrenzte Benutzer & Mandanten", "Individuelle ERP-/Buchhaltungs-API", "White-Label-Kundenportal", "Persönliches Onboarding & 24/7 SLA"],
        },
      ],
      faqTitle: "Häufig gestellte Fragen",
      faqs: [
        { q: "Können wir bestehende Excel-Kunden- und Stanzformlisten importieren?", a: "Ja, Ihre bestehenden CSV/Excel-Dateien lassen sich in wenigen Sekunden direkt importieren." },
        { q: "Sehen Maschinenführer in der Halle unsere Verkaufspreise?", a: "Nein. Die Rolle PRODUKTION (OPERATIONS) zeigt ausschließlich Stationen, Maße, Regalplätze und QR-Aufträge — keine Preise." },
        { q: "Sind unsere Geschäftsdaten von anderen Firmen getrennt?", a: "100 %. Jeder Mandant arbeitet vollständig isoliert mit verschlüsselten Sitzungen." },
      ],
      finalCtaTitle: "Bereit, Ihr Verpackungswerk zu digitalisieren?",
      finalCtaSub: "Starten Sie 14 Tage kostenlos oder testen Sie jetzt sofort die Live-Demo mit 3D-FEFCO, Rollen-Optimierung und PDF-Angeboten.",
      finalCtaBtn: "Live-Dashboard öffnen",
    },
  },
};

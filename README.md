# TaleBound

**TaleBound** (`1.0.0`), tamamen tarayıcı üzerinde çalışan (local-first / client-only), adım adım sihirbaz tabanlı bir **görsel roman ve etkileşimli hikâye oyun motoru**dur. Sunucu tarafı gerektirmez; projeler, medya varlıkları ve ayarlar kullanıcının cihazındaki **IndexedDB** alanında saklanır.

---

## Özellikler

- **5 Adımlı Stüdyo Sihirbazı**: Tür/yapı seçimi, hikâye & karakter tanımlama, dallanan sahne ağacı, menü/tema özelleştirme ve dışa aktarma.
- **Çoklu Dil Desteği (7 Arayüz Dili)**: Türkçe (`tr`, varsayılan), Azerice (`az`), İngilizce (`en`), İspanyolca (`es`), Fransızca (`fr`), Rusça (`ru`) ve Japonca (`ja`).
- **8 Stüdyo Teması**: Koyu, Açık, Sıcak Toprak ve ek kontrast/stil temaları (`public/theme-init.js` ile ilk boyamada FOUC olmadan uygulanır).
- **Gelişmiş Medya & Dither Laboratuvarı**: Görsel sıkıştırma, tahribatsız dither işleme (Web Worker destekli), LRU/bayt bütçeli Object URL önbelleği.
- **Yedekleme & Proje Taşıma**:
  - **`.talebound.zip`**: Metadata (`project.json`) + ham ikili medya (`assets/`, `compression: 'STORE'`).
  - Geriye dönük uyumlu **`.json`** içe aktarma.
- **Oyun Dışa Aktarma**:
  - **Tek dosya HTML** (taşınabilir paylaşım; büyük medya projeleri için boyut uyarısı).
  - **ZIP oyun paketi** (`index.html` + `assets/` klasörü; büyük projeler için önerilir).
  - Opsiyonel **çevrimdışı mod** seçeneği (dış font bağımlılığını kaldırır).
- **Veri Bütünlüğü & Çoklu Sekme Koruması**: Monotonik `revision` kontrolü, Web Locks API (+ fallback koordinasyonu), çalışma zamanında doğrulanan `BroadcastChannel` mesajları.
- **Güvenlik Sertleştirmesi**:
  - Magic-byte MIME doğrulaması, SVG reddi, EXIF temizleme, güvenli dosya adı/ZIP bomb sınırları.
  - Export runtime ve stüdyo için sıkı `Content-Security-Policy` (CSP).
  - HTML/CSS/JS/font/URL enjeksiyonuna karşı kaçış ve allowlist denetimleri.
- **PWA / Çevrimdışı Çalışma**: Service Worker ile uygulama kabuğunun önbelleğe alınması; ilk yüklemeden sonra çevrimdışı açılabilir.

---

## Kurulum ve Geliştirme

Resmi paket yöneticisi: **Bun** (`bun.lock` ile kilitli).

```bash
bun install --frozen-lockfile
bun run dev
```

Geliştirme sunucusu güvenlik gereği varsayılan olarak yalnızca yerel makinede (`http://localhost:3000`) dinler.

### Komutlar

| Komut | Açıklama |
| --- | --- |
| `bun run dev` | Geliştirme sunucusunu yalnızca `localhost` üzerinde başlatır (port `3000`) |
| `bun run dev:network` | Geliştirme sunucusunu yerel ağdaki diğer cihazlara açar (`--host=0.0.0.0`; yalnızca güvenilir ağlarda kullanılmalıdır, production sunucusu değildir) |
| `bun run lint` | TypeScript sıkı tip kontrolünü çalıştırır (`tsc --noEmit`) |
| `bun run test` | Vitest birim ve entegrasyon testlerini çalıştırır (**23 dosya / 175 test**; Not: `bun test` doğrudan Bun test çalıştırıcısını açtığından kullanılmaz, `bun run test` kullanılmalıdır) |
| `bun run test:watch` | Vitest testlerini izleme modunda çalıştırır |
| `bun run build` | Üretim paketini (`dist/`), CSP etiketini ve SW precache hash'ini oluşturur |
| `bun run preview` | `dist/` çıktısını yerel olarak önizler (yalnızca yerel test amaçlıdır; production hosting yerine geçmez) |
| `bun run clean` | Windows, macOS ve Linux uyumlu şekilde `dist/` ve `server.js` çıktılarını temizler |

---

## Dağıtım (Kök veya Alt Dizin)

TaleBound tamamen statik bir SPA olarak herhangi bir statik barındırmaya (GitHub Pages, Netlify, Cloudflare Pages, Vercel, Nginx vb.) dağıtılabilir.

```bash
bun run build
```

Üretim derlemesi varsayılan olarak göreli `./` taban yolu ve `dist/.nojekyll` çıktısı ürettiği için GitHub Pages alt dizinlerinde (`/TaleBound/`) ek ayar olmadan çalışır (`.github/workflows/deploy-pages.yml` dahil). Özel bir mutlak yol gerekirse:

```bash
VITE_BASE_PATH=/talebound/ bun run build
```

> Not: `vite.config.ts` production `build` sırasında `NODE_ENV=production` değerini otomatik zorlar; yine de CI/CD ortamlarında `NODE_ENV=production` değişkeninin açıkça ayarlanması önerilir.

Ayrıntılar için `.env.example` dosyasına bakın. Uygulama hiçbir gizli API anahtarı veya sunucu ortam değişkeni gerektirmez (`VITE_*` önekli değişkenler tarayıcı paketine gömüldüğünden gizli anahtar içermemelidir; yerel `.env` / `.env.*` dosyaları `.gitignore` ile dışlanır).

### HTTP Güvenlik Başlıkları (Barındırma / CDN)

`index.html` içindeki CSP `<meta>` etiketi `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` ve `HSTS` başlıklarını tek başına sağlayamaz. Bu nedenle depoda hazır yapılandırmalar yer alır:

- **Netlify / Cloudflare Pages**: `public/_headers` ve `public/_redirects` (SPA deep-link fallback; `dist/` çıktısına kopyalanır, SW precache listesine eklenmez).
- **Vercel**: kök dizindeki `vercel.json` (güvenlik başlıkları, `Cache-Control` ve statik dosyaları hariç tutan SPA `rewrites`).
- **Nginx örneği**:

```nginx
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "DENY" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Resource-Policy "same-origin" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
```

> Uygulamayı bilerek başka bir alan adındaki `<iframe>` içinde gömecekseniz `frame-ancestors 'none'` ve `X-Frame-Options: DENY` ayarlarını kendi köken listenize göre gevşetin.

---

## Tarayıcı Desteği ve PWA Notları

- Güncel **Chrome / Edge**, **Firefox** ve **Safari** sürümleri (ES2020+, IndexedDB, Canvas, Web Crypto, Blob/Object URL).
- `navigator.locks` (Web Locks API) ve `BroadcastChannel` desteklenmeyen ortamlarda güvenli fallback mekanizmaları devreye girer.
- **PWA İkonları**: `public/manifest.webmanifest` gerçek `192×192` (`icons/icon-192.png`, `any`), `512×512` (`icons/icon-512.png`, `any`) ve güvenli alanlı `512×512` (`icons/icon-maskable-512.png`, `maskable`) PNG ikonlarını; `index.html` ise `180×180` (`icons/apple-touch-icon.png`) simgesini kullanır.
- **PWA Çevrimdışı Davranış**:
  - İlk açılışta uygulama dosyalarının önbelleğe alınabilmesi için ağ bağlantısı gerekir.
  - Sonraki açılışlarda uygulama kabuğu çevrimdışı yüklenir; dış Google Fonts kaynakları erişilemiyorsa yerel sistem fontlarıyla sorunsuz çalışmaya devam eder.
  - Aktif düzenleme sekmesinde veri kaybını önlemek için yeni Service Worker sürümleri yalnızca ilk kurulumda otomatik etkinleşir; sonraki güncellemeler üstte beliren kontrollü güncelleme bildirimiyle kullanıcı onayladığında (`SKIP_WAITING`) devreye alınır.
  - Önbellek (`Cache API`) temizliği kullanıcı projelerini (`IndexedDB`) etkilemez.

## Yedekleme ve Geri Yükleme

- **Yedek Alma**: Üst sağ menüden **Projeyi Dışa Aktar** seçeneğiyle projenizi tüm medya dosyalarıyla birlikte `.talebound.zip` olarak cihazınıza kaydedin.
- **Geri Yükleme**: Üst sağ menüden **Proje İçe Aktar** ile `.talebound.zip` (veya eski `.json`) dosyasını seçin; içe aktarma onay penceresinde mevcut projenizi önce yedekleyebilirsiniz.
- **Kurtarma**: Bozuk/geçersiz arşivlerde mevcut IndexedDB projesi işlem bütünlüğü gereği korunur.

---

## Gizlilik ve Güvenlik Modeli

- TaleBound tamamen **istemci taraflı** çalışır; kullanıcı projeleri, görselleri, sesleri veya kişisel verileri herhangi bir sunucuya gönderilmez.
- **Stüdyo CSP’si** (`vite.config.ts` / `_headers` / `vercel.json`): `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, HTTP başlıklarında `frame-ancestors 'none'`.
- **Dışa aktarılan oyunların CSP’si** (`src/utils/exportSecurity.ts`): `default-src 'none'`, `connect-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`; tek dosya HTML’de SHA-256 hash tabanlı inline script/stil izni, ZIP paketinde yalnızca `'self'`.
- Üçüncü parti tek isteğe bağlı ağ kaynağı Google Fonts’tur; export ekranında çevrimdışı mod seçildiğinde oyun çıktısında hiçbir dış ağ çağrısı yer almaz.

---

## Bilinen Sınırlamalar

- **Tarayıcı Depolama Kotaları**: Büyük projeler tarayıcının IndexedDB kotasına (cihaza ve tarayıcıya göre değişir) tabidir; düzenli `.talebound.zip` yedeği önerilir.
- **Tek Dosya HTML Dışa Aktarma**: Çok sayıda yüksek çözünürlüklü görsel/ses içeren projelerde tek HTML dosyası RAM kullanımını artırır; bu tür projelerde **ZIP oyun paketi** önerilir.
- **Otomatik Test Notu**: Depodaki `bun run test` paketi 23 dosyada 175 Vitest birim/bileşen/JSDOM/runtime testini kapsar; canlı CDN ve fiziksel mobil cihaz kontrolleri yayından sonra ayrıca yürütülmelidir.

---

## Sürüm Geçmişi

### `1.0.0` (19 Aralık 2026)
- `.talebound.zip` ikili yedekleme/geri yükleme ve `.json` geriye dönük uyumluluk.
- Çoklu sekme `revision` çakışma koruması, Web Locks/fallback ve `BroadcastChannel` doğrulaması.
- Export runtime XSS/CSS/font/URL güvenlik sertleştirmesi, sıkı CSP ve çevrimdışı export modu.
- Web Worker destekli dither işleme, bayt bütçeli Object URL önbelleği ve büyük proje bellek optimizasyonları.
- Alt dizin dağıtımı (`VITE_BASE_PATH`), göreli manifest/SW kapsamı ve güvenli SW güncelleme yaşam döngüsü.
- 5 dil (`tr`, `en`, `es`, `fr`, `ja`) tam anahtar/parametre eşitliği ve Kullanım Şartları & Gizlilik modalı.
- Yeni projelerde varsayılan örnek hikâye/karakter/diyalog metinlerinin kaldırılması (boş başlangıç alanları, mevcut kullanıcı projeleri korunur).
- Bun (`bun.lock`) tek resmi paket yöneticisi standardizasyonu.

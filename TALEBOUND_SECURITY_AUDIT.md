# TaleBound — Güvenlik Denetim Raporu

**Denetim Tarihi:** 23 Aralık 2026  
**Kapsam:** %100 Salt-Okunur Güvenlik Denetimi — XSS, Content-Security-Policy (CSP), ZIP Bombası / Path Traversal, Magic Bytes, EXIF/Metadata Temizliği, `localStorage` / IndexedDB, Service Worker / Web Worker, Bağımlılık (`npm audit`) ve Harici Bağlantılar  
**Kod Değişikliği:** 0

---

## Güvenlik Duruşu Özeti

TaleBound mimarisi çoğu kritik saldırı yüzeyinde güçlü katmanlı savunmalar içermektedir (`htmlBuilder.ts`, `exportSecurity.ts`, `zipSecurity.ts`, `backupSecurityConfig.ts`, `imageMetadataStripper.ts`). `dangerouslySetInnerHTML`, `innerHTML`, `eval`, harici CDN script enjeksiyonu veya üçüncü taraf izleme tespit edilmemiştir (`securityHardening.test.ts:36` içindeki tek `new Function` test doğrulaması hariç). Bununla birlikte **CSP kapsama tutarsızlıkları, AVIF/GIF metadata temizliği istisnası, lockfile eksikliği nedeniyle bağımlılık CVE denetimi yapılamaması** ve bazı medya/storage doğrulama boşlukları aşağıda belgelenmiştir.

---

## Güvenlik Bulguları

### SEC-01: Studio `STUDIO_PRODUCTION_CSP` ve `public/_headers` `style-src` içinde inline `style=""` politikası çakışma riski
- **Sorunun açıklaması:** `vite.config.ts:11` ve `public/_headers:13` üzerinde `Content-Security-Policy` şu kuralı taşır: `style-src 'self' https://fonts.googleapis.com` (`'unsafe-inline'` veya `style-src-attr` istisnası olmadan). Uygulama kodunda React CSSOM (`style={{...}}`) atamaları modern tarayıcılarda çalışsa da üçüncü taraf animasyon kütüphanesi (`motion` v12) veya statik HTML/SVG `style` niteliği yazan herhangi bir yol veya eski WebKit/Safari sürümleri sıkı `style-src` altında satır içi stil ihlali üretebilir; ayrıca üretilen `offline.html` (`pwaBuilder.ts:383-447`) kendi `<meta http-equiv="Content-Security-Policy">` başlığını hiç içermez ve satır içi `<style>` etiketi kullanır (`public/_headers` CSP'si yalnızca HTTP başlığıyla sunulan barındırıcılarda devralınır).
- **Etkilenen dosya ve satırlar:** `vite.config.ts:8-21`, `public/_headers:13`, `src/utils/export/pwaBuilder.ts:383-447`
- **İlgili fonksiyon / bileşen:** `STUDIO_PRODUCTION_CSP`, `buildPwaOfflineHtml`
- **Yeniden üretme adımları:**
  1. `npm run build` sonrası `dist/index.html` içindeki CSP `<meta>` etiketini inceleyin.
  2. Export edilen PWA içindeki `offline.html` dosyasını inceleyin: `<meta http-equiv="Content-Security-Policy">` etiketi yoktur ve `<style>` inline gömülüdür.
- **Kullanıcıya etkisi:** HTTP güvenlik başlıkları olmayan statik barındırıcılarda `offline.html` CSP koruması olmadan açılır; Studio tarafında `style-src-attr` olmadan `style` niteliği enjekte eden bileşenlerde stil engellemesi riski doğar.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** `buildPwaOfflineHtml` çıktısına `sha256` tabanlı sıkı bir CSP `<meta>` etiketi (`default-src 'none'; style-src 'sha256-...'; img-src 'self'; base-uri 'none'; form-action 'none'`) ekleyin; Studio CSP'sini gerçek `vite preview` üzerinde `motion` geçişleriyle tarayıcı CSP raporlamasıyla doğrulayın.
- **Test edilip edilmediği:** Statik kod ve `npm run build` çıktısı üzerinden doğrulandı (`vite preview` üzerinde HTTP response header'lı `public/_headers` dağıtımı canlı Netlify/Cloudflare ortamında test edilmedi).

### SEC-02: `package-lock.json` bulunmadığı için `npm audit` çalıştırılamıyor ve bağımlılık bütünlüğü doğrulanamıyor
- **Sorunun açıklaması:** Depo kökünde `package-lock.json`, `yarn.lock` veya `pnpm-lock.yaml` yoktur ve `package.json` şapka (`^`) sürüm aralıkları kullanmaktadır (`jszip: ^3.10.2`, `vite: ^8.3.0`, `react: ^19.0.1`). `npm audit --json` komutu `ENOLOCK` hatasıyla başarısız olmaktadır.
- **Etkilenen dosya ve satırlar:** `package.json:16-35` (kilit dosyası eksik)
- **İlgili fonksiyon / bileşen:** Paket yönetimi ve tedarik zinciri güvenliği
- **Yeniden üretme adımları:** Proje kökünde `npm audit --json` ve `ls -la package-lock.json` çalıştırın.
- **Kullanıcıya etkisi:** Farklı ortamlarda farklı alt sürüm (`semver` caret) paketler kurulabilir; bilinen CVE güvenlik açıkları otomatik denetlenemez.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** Güncel güvenli çözümlenmiş sürümlerle deterministik bir `package-lock.json` oluşturun ve CI'da `npm ci && npm audit --audit-level=high` adımı çalıştırın.
- **Test edilip edilmediği:** Evet — `npm audit --json` (`ENOLOCK`) ve `ls` ile doğrulandı.

### SEC-03: AVIF ve animasyonlu GIF görsellerde EXIF/XMP/IPTC metadata (GPS dahil) temizlenmeden saklanıyor
- **Sorunun açıklaması:** `imageMetadataStripper.ts:360-378` PNG, JPEG ve WebP dosyalarındaki gizli metadata chunk'larını (EXIF/GPS/XMP/IPTC/iTXt/COM) başarıyla temizlemektedir; ancak animasyonlu **GIF** ve **AVIF** formatlarında `status: 'unsupported'` döndürerek dosyayı metadata temizlemeden olduğu gibi saklamakta ve exported HTML/ZIP/PWA içine geçirmektedir (kod içinde animasyonu bozmamak için bilinçli bırakılmıştır).
- **Etkilenen dosya ve satırlar:** `src/utils/imageMetadataStripper.ts:360-378`, `src/utils/backupSecurityConfig.ts`
- **İlgili fonksiyon / bileşen:** `stripImageMetadataFromBytes` (`imageMetadataStripper.ts`)
- **Yeniden üretme adımları:**
  1. İçinde XMP veya Application Extension / Comment blokları bulunan bir `.gif` ya da EXIF'li `.avif` görseli Studio varlık havuzuna yükleyin.
  2. Export sonrası ikili dosya içindeki comment/XMP bloğunun hâlâ durduğunu görün.
- **Kullanıcıya etkisi:** Yazarın yüklediği AVIF/GIF varlıklarındaki cihaz/yazar/yazılım veya olası gizli metadata bilgileri dışa aktarılan oyun paketinde kalabilir; ayrıca stüdyo arayüzünde yalnızca `unsupported` iç durumu döner, kullanıcıya uyarı gösterilmez.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** GIF'te yalnızca `Comment Extension (0x21 0xFE)` ve `XMP Application Extension` alt bloklarını animasyon karelerine dokunmadan byte düzeyinde temizleyin; AVIF için en azından kullanıcıya "metadata temizlenemedi" bilgisi gösterin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

### SEC-04: `mediaProcessor.ts` tarafında büyük PNG'lerin Canvas re-encode veya ZIP/HTML dışa aktarımında `blob:` / `data:` URL köken & boyut sınırları
- **Sorunun açıklaması:**
  - `exportSecurity.ts:113-174` (`isSafeRuntimeMediaUrl`) `javascript:`, `vbscript:`, `http:`, `https:`, `data:text/html` ve `data:image/svg+xml` URL'lerini güçlü şekilde engeller; `backupSecurityConfig.ts:151-308` hem magic-byte imzası kontrol eder hem `<svg`, `<?xml`, `<html`, `<script` imzalı markup taşıyan dosyaları reddeder.
  - Ancak `exportSecurity.ts:170` `data:` URL boyutunu doğrudan sınırlamaz (yükleme/import katmanında 25 MB/32 MB sınırına güvenir). Eğer el ile düzenlenmiş bir save/project JSON içinde aşırı büyük `data:` URI gömülürse yalnızca üst JSON dosya boyutu sınırı devreye girer (`VN_MAX_SAVE_FILE_BYTES = 512 KB`, yedekler `BACKUP_SECURITY_LIMITS`).
  - Ayrıca `StudioHeader` / `BetaWelcomeModal` / `AboutContactModal` harici bağlantıları (`instagram`, `linkedin`, `github`, `fiuby`, `mailto:`) `target="_blank" rel="noopener noreferrer"` kullanmaktadır (tabnabbing koruması mevcut).
- **Etkilenen dosya ve satırlar:** `src/utils/exportSecurity.ts:113-174`, `src/utils/backupSecurityConfig.ts:151-308`, `src/components/BetaWelcomeModal.tsx:183-310`
- **İlgili fonksiyon / bileşen:** `isSafeRuntimeMediaUrl`, `inspectMediaMagicSignature`
- **Yeniden üretme adımları:** `exportSecurity.ts` ve `backupSecurityConfig.ts` birim testleri ve kod incelemesiyle doğrulanmıştır.
- **Kullanıcıya etkisi:** Bilinen SVG/HTML XSS ve ZIP path traversal (`..`, mutlak yol, control chars, `>100x` sıkıştırma oranı >1MB, `>2000` girdi) saldırı vektörleri kapalıdır.
- **Önem seviyesi:** `INFO`
- **Önerilen düzeltme:** `isSafeRuntimeMediaUrl` içinde `data:` URI uzunluk üst sınırı (örn. 35 MB) ek savunma derinliği olarak düşünülebilir.
- **Test edilip edilmediği:** Vitest `securityHardening.test.ts` + kod incelemesiyle doğrulandı.

### SEC-05: Dışa Aktarılan Oyun `Service Worker` (`sw.js`) ve CSP Savunması İncelemesi
- **Sorunun açıklaması:** `pwaBuilder.ts:450-753` üretilen PWA `sw.js` betiğinde `POST`/yöntem dışı istekleri yoksayar, cross-origin istekleri yalnızca izin verilen Google Font origin'leri dışında önbelleğe almaz (`allowGoogleFonts` kapalıysa onları da almaz), eski önbellekleri yalnızca kendi `CACHE_PREFIX` öneki altında temizler, Range isteklerini (`206`) yalnızca bellek içi tam `200` önbellekten dilimleyerek önbellek zehirlenmesini önler ve `localStorage`/`IndexedDB` kayıtlarına dokunmaz. Export `index.html` (`htmlBuilder.ts` + `exportSecurity.ts:302-349`) ise `default-src 'none'`, `object-src 'none'`, `frame-src 'none'`, `base-uri 'none'`, `form-action 'none'` ve sıfır `'unsafe-eval'` / `'unsafe-inline'` ile çok sıkı bir CSP üretir (`single-html` modunda tam SHA-256 hash kullanır).
- **Etkilenen dosya ve satırlar:** `src/utils/export/pwaBuilder.ts:450-753`, `src/utils/exportSecurity.ts:281-349`, `src/utils/export/exportIntegrity.ts:51-54`
- **İlgili fonksiyon / bileşen:** `buildPwaServiceWorkerScript`, `buildExportCspContent`, `assertExportIntegrity`
- **Yeniden üretme adımları:** `exportIntegrity.test.ts` ve `pwaBuilder.test.ts` tarafından doğrulanır.
- **Kullanıcıya etkisi:** Export edilen PWA'larda güçlü CSP ve origin-izole Service Worker çalışır; tek eksiklik `SEC-01` altında belirtilen `offline.html` CSP `<meta>` eksikliğidir.
- **Önem seviyesi:** `INFO`
- **Önerilen düzeltme:** `SEC-01`'deki gibi `offline.html` için de CSP `<meta>` başlığı ekleyin.
- **Test edilip edilmediği:** Vitest (`exportIntegrity.test.ts`, `pwaBuilder.test.ts`) ve statik inceleme ile doğrulandı.

### SEC-06: `postMessage` & Tarayıcı Sekmeler Arası Mesajlaşma İncelemesi
- **Sorunun açıklaması:** `public/sw.js:192-204` (`message` listener) ve `pwaBuilder.ts:604-609` içindeki Service Worker mesaj işleyicileri yalnızca `typeof event.data === 'object'` ve sabit `type === 'SKIP_WAITING'` / `'GET_VERSION'` komutlarını kabul eder (`MessageChannel` port cevabı dahil). Uygulama genelinde `window.addEventListener('message', ...)` üzerinden işlenen güvensiz `origin` kontrolsüz bir cross-window dinleyici bulunmamaktadır.
- **Etkilenen dosya ve satırlar:** `public/sw.js:192-204`, `src/utils/export/pwaBuilder.ts:604-609`, `src/utils/tabSync.ts`
- **İlgili fonksiyon / bileşen:** Service Worker message handler, `tabSync` (`BroadcastChannel` / `storage`)
- **Yeniden üretme adımları:** Kod genelinde `postMessage` / `addEventListener('message'` aramasıyla doğrulanmıştır.
- **Kullanıcıya etkisi:** Cross-origin `postMessage` kaynaklı DOM XSS veya durum manipülasyonu riski görülmemiştir.
- **Önem seviyesi:** `INFO`
- **Önerilen düzeltme:** Ek değişiklik gerekmez; `public/sw.js:194` `event.source` kontrolünü koruyun (export `pwaBuilder.ts:606` içinde de tutarlılık için `event.source` kontrolü eklenebilir).
- **Test edilip edilmediği:** Kaynak kod taramasıyla doğrulandı.

---

## Yerel Ortamda Test Edilemeyen Alanlar

1. **Çevrim içi `npm audit` CVE Sorgusu:** Kilit dosyası (`package-lock.json`) olmadığı için (`ENOLOCK`) üretim ve geliştirme paketlerinin bilinen güvenlik açıkları taranamadı.
2. **Gerçek Üretim Sunucusunda (`public/_headers` + CSP) Tarayıcı CSP Raporlama Testi:** `vite dev` CSP başlığı uygulamaz; `public/_headers` yalnızca Cloudflare Pages / Netlify dağıtımında tarayıcıya ulaşır.
3. **Kötü Niyetli 1 GB+ ZIP Bombası Stres Testi:** Zip doğrulayıcı kuralları (`zipSecurity.ts`) birim testleriyle doğrulanmıştır ancak dev bellek limitli container içinde yüzlerce MB gerçek bozuk/poliglot arşiv dosyalarıyla fuzzing yapılmamıştır.

---

## Önceliklendirilmiş Düzeltme Yol Haritası

1. **HIGH:** `SEC-02` — `package-lock.json` oluşturun ve `npm audit` güvenlik taramasını CI sürecine ekleyin.
2. **MEDIUM:** `SEC-01` — `offline.html` içine `sha256` tabanlı `<meta http-equiv="Content-Security-Policy">` ekleyin; Studio production CSP + `motion` uyumluluğunu canlı `vite preview` üzerinde doğrulayın.
3. **MEDIUM:** `SEC-03` — GIF yorum/XMP bloklarını animasyonu bozmadan temizleyin ve AVIF/GIF metadata korunma durumunu kullanıcıya bildirin.
4. **INFO:** `SEC-04`, `SEC-05`, `SEC-06` — `data:` URI boyut savunma derinliği ve export SW `event.source` tutarlılığı ekleyin.

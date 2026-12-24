# TaleBound — Rehber Sistemi Yeniden Hazırlama Raporu

TaleBound kullanım kılavuzu, mevcut kod tabanındaki gerçek özelliklerle tam uyumlu olacak şekilde **13 bölüm / 33 kart** yapısında ve **7 dilde** baştan sona yeniden yazıldı; `GuideModal` arayüzü TaleBound'ın karanlık temasına (`--ui-*` belirteçleri) uygun, çoklu cihaz destekli ve canlı aramalı bir kılavuz deneyimine dönüştürüldü.

---

## 1. Yeniden Yazılan 13 Bölüm

| # | Bölüm ID | Türkçe Başlık | İçerik ve Şema |
|---|---|---|---|
| 01 | `about` | TaleBound Hakkında | Stüdyonun amacı, hedef kitle, görsel roman tanımı, temel özellikler ve `workflow` şeması |
| 02 | `getting-started` | İlk Başlangıç | 5 adımlı sihirbaz, proje adlandırma, IndexedDB otomatik kayıt, `.talebound.zip`/`.json` yedekleme |
| 03 | `visual-design` | Görsel Tasarım ve Tema | Tek kaynak çözünürlük/en-boy oranı, 11 yazı tipi, 5 kenarlık stili, saydamlık, özel renk seçici, daktilo sesi ve hızı |
| 04 | `main-menu` | Ana Menü Tasarımı | Başlık/arka plan/müzik/intro splash, yerleşik menü eylemleri, X/Y/Z yerleşim editörü, cetvel/ızgara ve `coords` şeması |
| 05 | `scene-editor` | Sahne Editörü | Sahne oluşturma/sıralama, arka plan ve Dither Lab, karakter konumlandırma, geçişler, diyalog yazımı |
| 06 | `branching` | Dallanma ve Seçimler | Seçim düğmeleri, hedef sahneye yönlendirme, son sahne mantığı ve `branching` şeması |
| 07 | `media` | Medya Yönetimi | Görsel (`25 MB`) ve ses (`50 MB`) limitleri, `1500` dosya sınırı, SVG/HTML engeli, EXIF temizleme, Dither Lab |
| 08 | `save-system` | Kayıt Sistemi | Stüdyo IndexedDB kilidi (`RevisionConflictError`) + oyuncu `VN_SAVE_SLOTS = 6` manuel yuva + `slot 0` otomatik kayıt ve `save-slots` şeması |
| 09 | `preview-test` | Önizleme ve Test | Canlı önizleme paneli, tam ekran test, tema/ana menü/sahne sekmeleri, ses kontrolü |
| 10 | `export` | Dışa Aktarma | 3 gerçek çıktı modu (`single-html`, `zip-package`, `pwa-package`), `offlineStrict` font kontrolü ve `export-modes` şeması |
| 11 | `pwa` | PWA ve Uygulama Kimliği | 9 ikon/splash yuvası, karakter sınırları, `displayMode`, `orientation`, `manifest.webmanifest`, `sw.js` ve `pwa-layers` şeması |
| 12 | `troubleshooting` | Sorun Giderme | Ses otomatik oynatma, büyük WAV/medya uyarıları, çoklu sekme kayıt çakışması, çevrimdışı font ve PWA yükleme sorunları |
| 13 | `best-practices` | En İyi Uygulamalar | Dosya optimizasyonu, okunabilir kontrast, düzenli yedekleme ve yayın öncesi test kontrol listesi |

---

## 2. 7 Dil Eşitliği (Parity Tablosu)

Tüm dillerde bölüm sırası, bölüm sayısı ve kart sayısı birebir eşleşmektedir:

| Dil Kodu | Dil | Bölüm Sayısı | Kart Sayısı | Durum |
|---|---|---:|---:|---|
| `tr` | Türkçe | 13 | 33 | Tam |
| `az` | Azərbaycan dili | 13 | 33 | Tam (Türkiye Türkçesi kalıntısı yok) |
| `en` | English | 13 | 33 | Tam |
| `es` | Español | 13 | 33 | Tam |
| `fr` | Français | 13 | 33 | Tam |
| `ru` | Русский | 13 | 33 | Tam |
| `ja` | 日本語 | 13 | 33 | Tam |

- `guideModal.*` UI çeviri anahtarları tüm 7 dilde güncellendi ve 7 yeni anahtar eklendi (`tocLabel`, `resultsCount`, `stepsLabel`, `tipLabel`, `warningLabel`, `infoLabel`, `exampleLabel`).
- Toplam UI anahtarı sayısı: `1248` ham anahtar (`1228` çevrilebilir + `20` değişmez).
- Eski arama ipucu (`150 MB`) kaldırılarak güncel ipucu (`1280, dither, offlineStrict, PWA, 25 MB`) ile değiştirildi.

---

## 3. Kod Tabanında Doğrulanan Gerçek Özellikler ve Açıkça Bildirilen Eksik Özellikler

### Doğrulanan ve Belgelenen Gerçek Özellikler
- **5 Sihirbaz Adımı:** `1. Görsel Tasarım`, `2. Ana Menü`, `3. Sahne Editörü`, `4. Özet ve Durum`, `5. Önizleme & Export`.
- **Tek Çözünürlük Kaynağı (`StepThemeEditor`):** `1280×720` (16:9), `1600×900` (16:9), `1920×1080` (16:9), `1080×1920` (9:16), `1024×768` (4:3). Diğer adımlarda salt okunur rozetler gösterilir.
- **Adım 1 Özelleştirme:** 11 yazı tipi, 5 diyalog kutusu kenarlık stili, saydamlık kaydırıcısı, uygulama içi özel renk seçici, 4 daktilo ses seçeneği ve hız (`60/34/16 ms`) ayarı.
- **Ana Menü Yerleşim Editörü:** 9 çıpa noktası, `% / px / center` birimleri, Z-katmanı (`-100..+100`), ızgara yapıştırma (`8/10/16/20/25/40/50 px`), cetvel/kılavuzlar, hizalama, kilitleme/görünürlük, 40 adımlı geri al/yinele ve cihaz önizlemeleri.
- **Dither Lab:** 15 algoritma ve retro renk paletleri.
- **Medya Limitleri:** Görsel maks. `25 MB`, ses maks. `50 MB` (`3 MB` WAV uyarısı), proje başına maks. `1500` dosya, tek HTML ham medya uyarısı `40 MB`, SVG/SVGZ/HTML/XHTML/XML engeli ve desteklenen formatlarda EXIF/GPS/XMP/IPTC temizliği.
- **Kayıt ve Çıktı:** Stüdyoda IndexedDB otomatik kayıt ve çoklu sekme çatışma koruması; oyuncuda `6` manuel yuva + `slot 0` otomatik kayıt. Dışa aktarma modları: `single-html`, `zip-package`, `pwa-package`.
- **PWA Uygulama Kimliği:** 9 ikon/splash yuvası (`favicon`, `icon192`, `icon512` zorunlu; `maskableIcon` %80 güvenli alan), `appName` ≤ 80, `shortName` ≤ 30, `description` ≤ 500, `author` ≤ 120, `displayMode`, `orientation`.

### Mevcut Olmayan / Açıkça Eksik Olarak Belirtilen Özellikler
Rehber içinde çalışıyormuş gibi gösterilmemiş, ilgili bölümlerde şeffafça belirtilmiştir:
- **Ayrı "CDN tabanlı HTML" dışa aktarma modu yoktur** (yalnızca `offlineStrict` kapalıysa isteğe bağlı Google Fonts bağlantısı eklenir).
- **Ana Menüde ayrı bir "Oda (Room)" gezinme editörü yoktur** (karakter sahne konumları Adım 3 Sahne Editörü içindedir).
- **Uygulama Kimliği arayüzünde "Uygulama Kategorisi" seçicisi yoktur** (daha önce arayüzden kaldırılmıştır).
- **Yerleşik bulut senkronizasyonu veya kullanıcı hesabı sistemi yoktur** (tamamen yerel IndexedDB ve manuel `.talebound.zip` yedekleri kullanılır).

### Temizlenen Eski İfadeler
- Hazır tür şablonu kartları ve sıfırlama düğmesi referansları kaldırıldı.
- Adım 2 çözünürlük seçici referansları kaldırıldı.
- Eski `150 MB` medya limiti ipucu kaldırıldı.
- Eski 4 bölüm / 15 kart yapısı tamamen değiştirildi.

---

## 4. Arayüz Yeniden Tasarımı ve Görsel İyileştirmeler

- **Masaüstü / Tablet:** Sabit sol içindekiler kenar çubuğu (`w-64 lg:w-72`), canlı tam metin arama, sonuç sayacı, temizleme düğmesi, `info` / `tip` / `warning` uyarı kutuları, numaralı adım listeleri, kod/örnek blokları, 6 minimalist şematik diyagram (`GuideDiagram.tsx`), doğrudan adıma atlama düğmeleri ve Önceki/Sonraki bölüm gezintisi.
- **Telefon (`390×844`):** Tam yükseklikte (`h-[100dvh]`) karanlık sayfa düzeni ve açılıp kapanabilen içindekiler çekmecesi.
- **Canlı Tarayıcı İncelemesinde Yakalanıp Düzeltilen 3 Kusur:**
  1. `<input type="search">` nedeniyle Chromium'da özel `<X />` düğmesinin yanında beliren ikinci yerel temizleme ikonu, alanlar `type="text" role="searchbox"` olarak değiştirilerek giderildi.
  2. `coords` şemasındaki `(X, Y, Z)` kutusunun arkasından görünen kesikli artı çizgileri, kutuya opak `bg-[var(--ui-surface-2)]` ve `relative z-10` eklenerek tamamen kapatıldı.
  3. `1366×768` çözünürlükte kenar çubuğunun 13. maddesi için dikey dolgu `py-2` yerine `py-1.5` yapılarak 13 bölümün tamamının tek bakışta sığması sağlandı.

---

## 5. Değiştirilen ve Oluşturulan Dosyalar

- **Yeni Dosyalar:**
  - `src/data/guide/types.ts`
  - `src/data/guide/tr.ts`, `az.ts`, `en.ts`, `es.ts`, `fr.ts`, `ru.ts`, `ja.ts`
  - `src/components/GuideDiagram.tsx`
- **Güncellenen Dosyalar:**
  - `src/data/guideContent.ts`
  - `src/components/GuideModal.tsx`
  - `src/i18n/tr.ts`, `az.ts`, `en.ts`, `es.ts`, `fr.ts`, `ru.ts`, `ja.ts`
  - `src/components/GuideModal.test.tsx`
  - `src/i18n/azLocalization.test.tsx`

---

## 6. Doğrulama Sonuçları

- **Birim Testleri:**
  - `GuideModal.test.tsx`: **4/4** başarılı (7 dilde 13 bölüm/sıra eşleşmesi, eski ifade taraması, `az` dil kontrolü, içindekiler/arama/temizleme/adıma atlama ve anlık dil değişimi).
  - `azLocalization.test.tsx`: **5/5** başarılı (`1248`/`1228` anahtar sayıları ve Azerbaycanca rehber doğrulaması).
  - `sevenLanguages.test.tsx`: **8/8** başarılı.
  - Node testleri (`src/utils/*.node.ts`): **17/17** başarılı.
- **Derleme ve Statik Kontrol:** `compile_applet` başarılı, `lint_applet` (`tsc --noEmit`) **0 hata**.
- **Gerçek Tarayıcı (Chromium / Playwright CLI) Doğrulaması:**
  - **Masaüstü (`1366×768`):** `innerWidth: 1366`, `scrollWidth: 1366` (yatay taşma yok), 13 kenar çubuğu öğesinin tamamı ekrana sığıyor, opak `(X, Y, Z)` diyagram kutusu düzgün, arama çubuğunda tek temizleme düğmesi var.
  - **Tablet (`768×1024`):** Sabit sol menü ve sağ içerik dengeli, yatay taşma yok.
  - **Telefon (`390×844`):** `innerWidth: 390`, `scrollWidth: 390` (yatay taşma yok), açılır içindekiler çekmecesi sorunsuz açılıp kapanıyor.
  - **Konsol:** **0 hata, 0 uyarı**.
- **Kapsam Güvenliği:** Kullanıcı projeleri ve kayıt verileri değiştirilmedi.

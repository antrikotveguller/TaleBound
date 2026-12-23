# TaleBound — PWA Export Engine Mimari ve Uygulama Raporu

## 1. Genel Bakış
TaleBound Adım 5 (**Önizle & Dışa Aktar**) ekranına, mevcut **Tek Dosya HTML** ve **HTML + Medya Klasörü (.zip)** dışa aktarma modlarını bozmadan 3. dışa aktarma seçeneği olarak **Progressive Web App (PWA)** motoru eklendi (`'pwa-package'`).

Bu motor, her Visual Novel projesini kendi içinde izole edilmiş, göreceli yollarla (`./`) çalışan, hem kök (`/`) hem de alt klasör (`/oyun/`) barındırmasına uyumlu, Android/masaüstü/desteklenen tarayıcılara kurulabilir ve çevrim dışı çalışabilir bağımsız bir `.zip` paketi olarak üretir. TaleBound stüdyosunun kendi `/TaleBound/` manifesti ve Service Worker dosyası değiştirilmemiştir.

---

## 2. Dışa Aktarılan PWA ZIP Yapısı

Paket `<GüvenliProjeSlug>-pwa.zip` adıyla indirilir ve kökünde `<GüvenliProjeSlug>/` klasörü bulunur:

```text
<GüvenliProjeSlug>/
├── index.html
├── styles.css
├── runtime.js
├── pwa-client.js
├── manifest.webmanifest
├── sw.js
├── offline.html                 # İsteğe bağlı (ayar açıksa)
├── README.txt                   # Yerel localhost / HTTPS ve kurulum rehberi
└── assets/
    ├── icons/
    │   ├── favicon-16x16.png
    │   ├── favicon-32x32.png
    │   ├── favicon-48x48.png
    │   ├── apple-touch-icon.png
    │   ├── icon-192.png
    │   ├── icon-512.png
    │   └── icon-maskable-512.png
    │   └── splash-screen.png    # Yalnızca proje kimliğinde yüklüyse
    ├── images/                  # Yalnızca oyunda görsel / logo / dither efekti varsa
    ├── audio/                   # Yalnızca oyunda ses / müzik varsa
    └── fonts/                   # Yalnızca paketlenmiş yerel font dosyası varsa
```

- **Sıfır Boş Klasör Garantisi (`removeEmptyZipDirs`)**: `assets/images/`, `assets/audio/` ve `assets/fonts/` klasörleri yalnızca gerçekten dosya eklendiğinde oluşturulur; kullanılmayan boş dizinler arşivden temizlenir (`src/utils/gameExporter.ts`).

---

## 3. Uygulanan Temel Bileşenler ve Değişiklikler

| Modül / Dosya | Sorumluluk |
|---|---|
| `src/types/project.ts` | `ExportPackageMode` içine `'pwa-package'`, `AppDisplayMode` içine `'browser'`, `PwaExportProfile` (`'standalone' \| 'offline-ready' \| 'zip-package'`) ve `PwaExportConfig` eklendi. |
| `src/utils/appIdentity.ts` | `APP_DISPLAY_MODES` listesine `'browser'` eklendi; mevcut kimlik, kategori, tema/arka plan rengi ve ikon yuvaları PWA çıktısıyla doğrudan eşlendi. |
| `src/utils/export/pwaBuilder.ts` | `buildSafePwaScopeSlug`, `buildPwaManifest`, `buildPwaOfflineHtml`, `buildPwaServiceWorkerScript`, `buildPwaClientScript`, `buildPwaReadmeTxt` ve 12 maddelik `validatePwaPackage` doğrulayıcısı. |
| `src/utils/export/pwaIcons.ts` | Proje kimliğinde yüklü ikonları yeniden kullanır; eksik boyutları (`16/32/48/180/192/512` ve `%12` güvenli boşluklu `icon-maskable-512.png`) Canvas veya pure-JS IEEE 802.3 CRC-32 PNG üreticisiyle üretir. |
| `src/utils/export/assetProcessor.ts` & `src/utils/gameExporter.ts` | `buildPwaGamePackage` ve `exportPwaGamePackage` eklendi; medya dosyaları `assets/images/` ve `assets/audio/` altına içerik hash tekilleştirmesiyle yazılır. |
| `src/utils/export/htmlBuilder.ts` & `src/utils/exportSecurity.ts` | `'pwa-package'` modunda `viewport-fit=cover`, `theme-color`, Apple Touch meta etiketleri, `<link rel="manifest">`, favicon bağlantıları ve `pwa-client.js` eklenir; CSP yalnızca PWA modunda `worker-src 'self'` ve `manifest-src 'self'` izni verir (`single-html` ve `zip-package` `worker-src 'none'` olarak korunur). |
| `src/utils/export/exportIntegrity.ts` | `'pwa-package'` için `zipRootPrefix` altında tüm zorunlu kök dosyaları, medya yolları ve CSP kuralları doğrulanır. |
| `src/components/export/PwaExportCard.tsx` | Adım 5 içinde **Progressive Web App (PWA)** kartı: 3 profil (`Standalone PWA`, `Offline-ready PWA`, `PWA ZIP Paketi`), açılır ayarlar, HTTPS/`localhost` bilgilendirmesi ve canlı 12 noktalı doğrulama listesi. |
| `src/components/steps/StepPreviewAndExport.tsx` & `src/components/ExportPreflightModal.tsx` | Adım 5 dışa aktarma akışı ve ön kontrol penceresi PWA moduyla bağlandı. |
| `src/i18n/{tr,az,en,es,fr,ru,ja}.ts` | `appIdentity.displayModes.browser` ve tüm `pwaExport.*` anahtarları 7 dilde tam eşzamanlı olarak eklendi. |

---

## 4. Öne Çıkan Teknik Ayrıntılar ve Çözülen Kritik Sorunlar

1. **Proje / Önbellek İzolasyonu (`buildSafePwaScopeSlug`)**:
   - Aynı alan adında birden fazla exported PWA oyunu barındırıldığında önbellek veya `manifest.id` çakışmasını önlemek için `'active-project'` / `'default'` gibi genel kimlikler yok sayılır; her oyun için başlık + ilk sahne ID'si + FNV-1a hash tabanlı benzersiz slug üretilir (`id: "./?app=<slug>"`, SW önbellek öneki `tb-pwa-<slug>-`).
2. **Çevrim Dışı `<audio>` Range (`206 Partial Content`) Desteği (`handleCachedAudioRange`)**:
   - Tarayıcıların ses dosyaları için gönderdiği `Range: bytes=0-...` istekleri Cache API tarafından doğrudan `206` olarak saklanamaz. `sw.js`, tam `200` ses yanıtını `MEDIA_CACHE` içinde saklar ve çevrim dışı `Range` isteklerinde önbellekteki `ArrayBuffer` diliminden geçerli **RFC 7233 `206 Partial Content`** (`Content-Range`, `Accept-Ranges: bytes`) yanıtı üretir.
3. **Kayıt/Yükleme (`Save/Load`) ve Sürüm Güncelleme Ayrımı**:
   - Oyun kayıtları `localStorage` (`talebound_vn_saves_<oyunAnahtari>`) ve `IndexedDB` (`talebound_vn_saves_db_<oyunAnahtari>`) üzerinde tutulur. `sw.js` `activate` aşamasında yalnızca `CACHE_PREFIX` (`tb-pwa-<slug>-`) ile başlayan ve aktif sürüme ait olmayan Cache Storage adlarını temizler; oyuncu kayıtlarına hiçbir aşamada dokunmaz.
   - `pwa-client.js`, yeni bir Service Worker kurulduğunda aktif oyunu kesmeden `"Yeni bir sürüm hazır. Kayıtlarınız korunacaktır."` bildirimini gösterir; oyuncu **Güncelle** dediğinde `SKIP_WAITING` gönderip temiz yenileme yapar.
4. **`file://` Sınırlaması ve Kurulum Doğruluğu**:
   - Service Worker ve Web App Manifest API'leri gereği paket doğrudan `file://` üzerinden açıldığında kurulum ve çevrim dışı önbellek çalışmaz. Hem arayüzdeki bilgilendirmede hem `README.txt` içinde `localhost` (`npx serve .`, `python -m http.server 8080`) veya HTTPS barındırma zorunluluğu açıkça belirtilir.

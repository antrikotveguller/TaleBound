# TaleBound — Veri Bütünlüğü, Geriye Dönük Uyumluluk ve Platform Matrisi Raporu

**Denetim Tarihi:** 23 Aralık 2026  
**Kapsam:** %100 Salt-Okunur Denetim — Bölüm 11: Şema `v1`→`v2` Göçü, IndexedDB `v1/v2`→`v3` Yükseltmesi, Eski Kayıt/Yedek Formatları, Kırık/Eksik Asset Toleransı, Çoklu Sekme Çakışma Koruması, Masaüstü vs Mobil ve PWA Tarayıcı/HTTPS/iOS Safari Uyumluluğu  
**Kod Değişikliği:** 0

---

## Veri Bütünlüğü ve Uyumluluk Matrisi

| Bileşen / Katman | Desteklenen Sürüm / Durum | Korunan Mekanizma | Tespit Edilen Risk / Kısıt |
|---|---|---|---|
| Proje Şeması (`schemaVersion`) | `1` → `2` (`projectValidation.ts:54-55`) | `migrateLegacyProjectSchema` eksik `appIdentity`, `menuLayout`, `resolution`, `additionalLanguages`, `revision` alanlarını güvenle tamamlar | `pwaConfig` henüz şemada tanımlı değil (`COMPAT-01`) |
| Studio IndexedDB (`talebound_engine_db`) | `IDB_SCHEMA_VERSION = 3` (`indexedDb.ts:55`) | `v1/v2`→`v3` geçişinde `projects` ve `assets` mağazaları ile `contentHash` indeksi verileri koruyarak yükseltilir | — |
| Çoklu Sekme Kilitleme & Çakışma | `navigator.locks` + lease + `revision` (`tabSync.ts`) | Farklı sekme daha yeni `revision` yazdıysa `PROJECT_REVISION_CONFLICT` yakalanır ve sessiz ezme önlenir | Export edilen oyunda çoklu sekme `localStorage` save yarışı kilidi yoktur (`COMPAT-03`) |
| Görsel/Ses Asset Eksikliği | Preflight & Fallback (`StepPreviewAndExport`, `PlayerMainMenu`, `PlayerSceneView`) | Kırık/silinmiş asset ID'lerinde oyun çökmez; `GenreStageBackdrop` veya SVG karakter silueti devreye girer | Eski veya harici URL asset'leri `isSafeRuntimeMediaUrl` tarafından bilinçli reddedilir |
| Eski VN Kayıtları (`VN_SAVE_FORMAT_VERSION = 1`) | Format `1` | `sanitizeSaveSlotCandidate` eksik `saveName`, `characterSummary`, `dialogueLog` alanlarını varsayılanlarla doldurur | Export runtime `localStorage` okurken tam sanitizer uygulamıyor (`BUG-09`) ve `gameId: 'active-project'` çakışıyor (`BUG-01`) |
| PWA Barındırma & Tarayıcılar | HTTPS / `http://localhost` | Göreceli `./` yolları alt klasör (`github.io/Oyun/`) ve kök dizinde sorunsuz çalışır | `file://` ile doğrudan çift tıklamada SW/Manifest çalışmaz; iOS Safari `beforeinstallprompt` desteklemez |

---

## Uyumluluk ve Veri Bütünlüğü Bulguları

### COMPAT-01: `pwaConfig` proje şemasında (`TaleboundProject`) yer almadığı için `.talebound.zip` / `.json` yedekleri PWA dışa aktarım tercihini taşımıyor
- **Sorunun açıklaması:** `schemaVersion: 2` içindeki `TaleboundProject` (`src/types/project.ts:487-514`) `appIdentity` ve `preferredExportMode` alanlarını saklarken `PwaExportConfig` (`profile`, `displayMode`, `orientation`, `cacheVersion`, `includeOfflinePage`, `enableInstallPrompt`, `maxCacheMb`, `offlineStrictFonts`) alanını saklamaz. `StepPreviewAndExport.tsx:67-69` bu veriyi geçici React state olarak tutar.
- **Etkilenen dosya ve satırlar:** `src/types/project.ts:487-514`, `src/components/steps/StepPreviewAndExport.tsx:67-69`, `src/utils/projectValidation.ts`
- **İlgili fonksiyon / bileşen:** `TaleboundProject`, `StepPreviewAndExport`, `validateProject`
- **Yeniden üretme adımları:**
  1. Adım 5'te PWA profilini değiştirin ve Studio üzerinden proje yedeği (`.talebound.zip` veya `.json`) indirin.
  2. İndirilen `project.json` içinde PWA profilini arayın — yalnızca `appIdentity` vardır, `pwaConfig` yoktur.
- **Kullanıcıya etkisi:** Başka cihaza taşınan yedeklerde veya sonraki oturumlarda PWA paketleme tercihleri korunmaz.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** `TaleboundProject` arayüzüne geriye dönük uyumlu opsiyonel `pwaConfig?: PwaExportConfig` ekleyin ve `projectValidation.ts` içinde eski `v1`/`v2` projeler için `createDefaultPwaExportConfig` ile tamamlayın.
- **Test edilip edilmediği:** Kaynak kod ve tip tanımı incelemesiyle doğrulandı.

### COMPAT-02: Eski/bozuk şema ve eksik medya varlıklarında stüdyo ve oyuncu dayanıklılığı (Doğrulanan güçlü yan + kenar durumu)
- **Sorunun açıklaması:** `indexedDb.ts` (IDB `v1/v2` → `v3` migration ve rollback koruması) ile `projectValidation.ts` (`v1`→`v2` migration) silinmiş veya bozuk `assetId` referanslarını otomatik ayıklamadan önce `analyzeProjectForExport` üzerinden kullanıcıyı uyarır; oyuncu içinde `onError` geri dönüşü sayesinde kırık `<img>` etiketleri sahneyi kilitlemeden `GenreStageBackdrop` veya SVG siluetine düşer. Tek dikkat noktası: `projectValidation.ts:891` tüm içe aktarılan veya açılan projelere sabit `projectId = ACTIVE_PROJECT_ID` (`'active-project'`) atadığı için, kullanıcının ileride birden fazla bağımsız proje slotuna geçmesi gerekirse eski proje ID'leri kaybolur.
- **Etkilenen dosya ve satırlar:** `src/utils/projectValidation.ts:54-55, 891`, `src/db/indexedDb.ts:55`, `src/components/player/PlayerSceneView.tsx:81-109, 197-208`
- **İlgili fonksiyon / bileşen:** `validateProject`, `ACTIVE_PROJECT_ID`, `PlayerCharacterSprite`
- **Yeniden üretme adımları:** `indexedDb.test.ts`, `projectValidation.test.ts` ve `exportRuntimeBrowser.test.ts` testleriyle doğrulanmıştır.
- **Kullanıcıya etkisi:** Mevcut tek-aktif-proje mimarisi kararlıdır; ancak çoklu projeye veya oyuna özgü save kimliğine (`BUG-01`) geçerken sabit `'active-project'` üzerine yazımı engel teşkil eder.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Proje kaydında benzersiz `storyUid` (veya iç `projectId` korunurken depo anahtarını ayrı tutma) ekleyin ki dışa aktarılan oyunların `gameId` değeri birbirinden ayrışsın.
- **Test edilip edilmediği:** Vitest `indexedDb.test.ts` ve `projectValidation.test.ts` ile doğrulandı.

### COMPAT-03: Export edilen HTML/PWA oyununda iki açık sekme aynı anda `localStorage` save slotlarına yazarsa son yazan diğerini sessizce ezer
- **Sorunun açıklaması:** Stüdyo içi proje yazımı `tabSync.ts` (`Web Locks API` + `revision` kontrolü) ile çoklu sekme yarışına karşı korunurken, dışa aktarılan bağımsız oyunda (`runtimeMediaAndRouting.ts`) `tbPersistSaveSlots` doğrudan `localStorage.getItem`/`setItem` okuma-yazma döngüsü kullanır. Oyuncu aynı oyundan iki sekme açıp ikisinde de farklı slotlara kaydederse ikinci sekmenin yazımı birinci sekmenin slot eklemesini ezebilir.
- **Etkilenen dosya ve satırlar:** `src/utils/export/runtime/runtimeMediaAndRouting.ts`, `src/utils/tabSync.ts` (yalnızca Studio için)
- **İlgili fonksiyon / bileşen:** `tbPersistSaveSlots` vs `runWithIdbWriteLock`
- **Yeniden üretme adımları:** Export HTML oyununu aynı origin altında iki sekmede açıp Sekme A'da Slot 1'e, ardından sayfayı yenilemeden Sekme B'de Slot 2'ye kaydedin; Sekme B kendi belleğindeki eski haritayı yazarak Slot 1'i silebilir.
- **Kullanıcıya etkisi:** Nadir çoklu sekme oynanışında bir slottaki kaydın kaybolması riski doğar.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** Export runtime içinde `tbPersistSaveSlots` yazımından hemen önce `localStorage` üzerindeki güncel haritayı okuyup yalnızca değişen slot anahtarını birleştirin (slot-bazlı merge).
- **Test edilip edilmediği:** Kaynak kod karşılaştırmasıyla doğrulandı.

### COMPAT-04: Mobil vs Masaüstü ve PWA Tarayıcı Platform Sınırlamaları
- **Sorunun açıklaması:**
  - **`file://` Protokolü:** `pwaBuilder.ts:1017-1020` doğrudan diskten açılan `file://` dosyalarında Service Worker kaydını doğru şekilde atlar; `README.txt` bu kısıtı hem Türkçe hem İngilizce açıkça belgeler.
  - **Chrome / Edge (Desktop & Android):** `beforeinstallprompt` yakalanır ve özel kurulum düğmesi + önbellek güncelleme bildirimi (`SKIP_WAITING`) eksiksiz üretilir.
  - **iOS / iPadOS Safari:** WebKit `beforeinstallprompt` API'sini sunmadığı için kullanıcıya paylaş → "Ana Ekrana Ekle" rehber modalı gösterilir; ancak `manifest.webmanifest` içindeki bazı `orientation`/`display: fullscreen` değerleri iOS Safari tarafından yok sayılabilir ve `apple-touch-startup-image` etiketi şu anda üretilmemektedir (`BUG-10`).
  - **`.webmanifest` MIME Türü:** Eski/yanlış yapılandırılmış HTTP sunucularında `.webmanifest` dosyası `application/octet-stream` ile sunulursa Chrome PWA kurulumunu reddedebilir (`README.txt` içinde uyarı mevcut, `_headers` dosyası yalnızca Studio kökünü kapsar, export edilen PWA ZIP içinde sunucu config yoktur).
- **Etkilenen dosya ve satırlar:** `src/utils/export/pwaBuilder.ts:792-798, 920-942, 1016-1192`, `src/utils/export/htmlBuilder.ts:280-314`
- **İlgili fonksiyon / bileşen:** `buildPwaClientScript`, `buildPwaReadmeTxt`, `buildStandaloneGameHtml`
- **Yeniden üretme adımları:** `pwaBuilder.ts` ve `pwaBuilder.test.ts` incelemesiyle doğrulanmıştır.
- **Kullanıcıya etkisi:** Export edilen PWA paketi HTTPS üzerinde Chrome/Edge'de kurulabilir; iOS Safari için manuel "Ana Ekrana Ekle" gerekir.
- **Önem seviyesi:** `INFO`
- **Önerilen düzeltme:** PWA dışa aktarım ZIP paketine isteğe bağlı `_headers` (`.webmanifest` için `Content-Type: application/manifest+json; charset=utf-8` dahil) şablonu ekleyin ve `BUG-10` kapsamında iOS splash linkini bağlayın.
- **Test edilip edilmediği:** Kod incelemesi ve `pwaBuilder.test.ts` ile doğrulandı; canlı iOS Safari ve gerçek HTTPS sunucu kurulumu bu ortamda test edilmedi.

---

## Yerel Ortamda Test Edilemeyen Alanlar

1. **Gerçek iOS / iPadOS Safari PWA Kurulumu & Önbellek Davranışı:** Apple donanımı/WebKit bulunmadığından "Add to Home Screen", 7 gün ITP cache silme politikası ve `apple-touch-icon` / `apple-mobile-web-app-status-bar-style` rendering'i canlı doğrulanamadı.
2. **Android Chrome WebAPK Üretimi & Çevrim Dışı Uçak Modu Testi:** Export edilen PWA ZIP dosyasının gerçek HTTPS altında Android'e kurulup ağ kesildiğinde `sw.js` `206` audio range stream + `offline.html` sunumu yalnızca unit/kod analiziyle doğrulandı.
3. **Gerçek Çoklu Tarayıcı (`Firefox`, `WebKit`) E2E Matrisi:** Container'da yalnızca headless Chromium kurulu olduğundan Firefox (Service Worker / IDB / `<input type="range">` / dosya indirme) ve Safari davranışları canlı çalıştırılamadı.

---

## Önceliklendirilmiş Düzeltme Yol Haritası

1. **HIGH:** `COMPAT-01` — `pwaConfig` alanını `TaleboundProject` ve proje doğrulama/göç katmanına ekleyin.
2. **MEDIUM:** `COMPAT-02` — Projeye özgü kalıcı `storyUid` üreterek `'active-project'` ID sabitlemesinin çoklu oyun save çakışmasını (`BUG-01`) doğurmasını önleyin.
3. **LOW:** `COMPAT-03` — Export runtime `tbPersistSaveSlots` içinde yazım öncesi `localStorage` slot-merge uygulayın.
4. **INFO:** `COMPAT-04` — Export edilen PWA ZIP içine `_headers` MIME örneği ve iOS `apple-touch-startup-image` bağlantısı ekleyin.

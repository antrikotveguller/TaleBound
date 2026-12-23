# TaleBound — PWA Export Test ve Doğrulama Raporu

**Test Tarihi:** 23 Aralık 2026  
**Kapsam:** Birim testleri (`node:test`), entegrasyon/UI testleri (`Vitest`), TypeScript tip denetimi (`tsc --noEmit`), Vite üretim derlemesi (`compile_applet`) ve başsız Chromium (`playwright-cli`) uçtan uca canlı PWA + Stüdyo doğrulaması.

---

## 1. Otomatik Derleme ve Test Özeti

Son kod düzenlemelerinden **sonra** yeniden çalıştırılıp doğrulanan kontroller:

| Kontrol | Komut | Sonuç |
|---|---|---|
| TypeScript Tip Denetimi | `npm run lint` (`tsc --noEmit`) | Başarılı (`0` hata) |
| Üretim Derlemesi | `compile_applet` (`npm run build`) | Başarılı |
| Node Birim Testleri (`pwaBuilder.node.ts`) | `npx --yes tsx --test src/utils/export/pwaBuilder.node.ts` | `6/6` geçti (`710.76 ms`) |
| Diğer Node Motor Testleri | `npx --yes tsx --test src/utils/appIdentity.node.ts src/utils/menuLayout.node.ts src/utils/vnPlayerEngine.node.ts` | Tümü geçti (`exit code 0`) |
| Tam Vitest Paketi | `npm test` | `29` test dosyası, `198/198` test geçti |
| 7 Dil Tamlığı (`azLocalization.test.tsx`) | `npm test` içinde | `1201` ham anahtar / `1181` çevrilebilir anahtar (`0` eksik, `0` fazla, `0` Türkiyelizm) |

---

## 2. Başsız Chromium (`playwright-cli`) Canlı Doğrulama Sonuçları

Üretilen gerçek PWA paketleri (`v1.0.0` ve `v2.0.0`, `"Kayıp Ada"`, `projectId: "active-project"`, sabit sahne ID `"scene-ada-1"`, arka plan PNG + motor logosu PNG + BGM WAV ses dosyası) yerel HTTP sunucusu (`http://127.0.0.1:4179/`) üzerinden servis edilerek başsız Chromium ile test edilmiştir:

| # | Senaryo / Doğrulama Kriteri | Gözlenen Gerçek Sonuç | Durum |
|---|---|---|---|
| 1 | Adım 5 PWA seçeneği, ayarlar, profil geçişi (`Offline-ready PWA`) ve 12 noktalı doğrulama UI | `http://localhost:3000/TaleBound/` üzerinde `pwa-export-card`, ayar kontrolleri, `80 MB` bütçe eşleşmesi ve `pwa-export-download-btn` doğrulandı (`0` konsol hatası). | Geçti |
| 2 | Temiz ZIP klasör yapısı & boş dizin olmaması | `18` dosya üretildi; boş `assets/fonts/` dizini çıkarıldı, `zip.files` içinde boş klasör bulunmadı (`pwaExport.test.ts`). | Geçti |
| 3 | `manifest.webmanifest` HTTP `200` ve alan doğrulaması | `Content-Type: application/manifest+json; charset=utf-8`, `display: "standalone"`, izole `id: "./?app=kay-p-ada-scene-ada-1_18v0yen"`. | Geçti |
| 4 | İkon bütünlüğü (`16/32/48/192/512` `any` + `512` `maskable`) | Tüm `manifest.icons` yolları HTTP `200` ve geçerli PNG imzası (`89 50 4E 47`) döndü; `any` ve `maskable` amaçları ayrı tutuldu. | Geçti |
| 5 | Service Worker kaydı ve sayfa kontrolü | `navigator.serviceWorker.ready` -> `activeState: "activated"`, yeniden yükleme sonrası `controller: true`. | Geçti |
| 6 | Oyun bazlı önbellek ve kapsam izolasyonu | Genel `active-project` ID'si yok sayılarak `tb-pwa-kay-p-ada-scene-ada-1_18v0yen-{shell,fonts,media}-v1.0.0` önbellekleri oluşturuldu. | Geçti |
| 7 | Masaüstü (`1440×900`) & Mobil (`390×844`) responsive yerleşim | Yatay taşma yok (`1440===1440` ve `390===390`), `0` konsol hatası/uyarısı. | Geçti |
| 8 | Çevrim dışı modda (`setOffline(true)`) oyun yükleme ve medya | Offline modda sayfa yüklendi, sol altta `"Çevrim dışı mod"` etiketi görüldü, arka plan PNG (`naturalWidth: 96`) açıldı. | Geçti |
| 9 | Çevrim dışı WAV ses `Range` (`206 Partial Content`) desteği | `fetch(..., { headers: { Range: "bytes=0-127" } })` offline durumda SW üzerinden `206` (`bytes 0-127/2044`, `128` bayt) döndü. | Geçti |
| 10 | Çevrim içi/çevrim dışı Kayıt (`Yuva 1`) ve çevrim dışı Yükleme | `Yuva 1` kaydedildi; offline yeniden yükleme sonrası `"1. yuvadan yüklendi."` mesajıyla sahne yüklendi. | Geçti |
| 11 | Çevrim dışı JSON kayıt dışa & içe aktarma | `kayip-ada-save-001.json` indirildi, `Yuva 1` silindi, ardından JSON içe aktarılarak yuva geri yüklendi. | Geçti |
| 12 | SW Sürüm Güncelleme (`v1.0.0` -> `v2.0.0`) ve eski önbellek temizliği | `"Yeni bir sürüm hazır. Kayıtlarınız korunacaktır."` bannerı göründü; **Güncelle** sonrası yalnızca `v2.0.0` önbellekleri kaldı. | Geçti |
| 13 | Güncelleme sonrası oyuncu kayıtlarının korunması | `v2.0.0` geçişinden sonra `talebound_vn_saves_kay-p-ada-scene-ada-1_18v0yen` (`localStorage`) ve `talebound_vn_saves_db_kay-p-ada-scene-ada-1_18v0yen` (`IndexedDB`) kayıtları eksiksiz korundu. | Geçti |
| 14 | CSP izolasyonu (`Single HTML` & `ZIP` geriye dönük uyumluluk) | `Single HTML` ve `ZIP` çıktıları `worker-src 'none'` olarak korundu (`pwaExport.test.ts` + `gameExporter.test.ts`); yalnızca PWA `worker-src 'self'` kullanır. | Geçti |
| 15 | Eksik/bozuk manifest & güvensiz yol yakalama | `validatePwaPackage` bozuk manifest, `..` yol geçişi ve eksik varlıkları hata/uyarı olarak yakaladı (`pwaBuilder.node.ts`). | Geçti |
| 16 | Yerel `file://` kısıtlaması ve barındırma uyarısı | `README.txt` ve Stüdyo PWA kartı `file://` sınırlamasını ve `HTTPS`/`localhost` gereksinimini açıkça belgeler. | Geçti |

---

## 3. Bilinen Sınırlar (Manuel / Cihaz Dışı Kapsam)

- **Fiziksel Cihaz Kurulumu (Android Chrome / Masaüstü PWA Penceresi / iOS Safari "Ana Ekrana Ekle")**: Konteyner ortamındaki başsız Chromium kurulum penceresi işletim sistemi düzeyinde gerçek ana ekran kısayolu veya APK/WebAPK oluşturmadığı için `manifest`, ikonlar, Service Worker ve `beforeinstallprompt` dinleyicisinin teknik uygunluğu doğrulanmıştır; fiziksel Android/iOS cihazlarda ana ekrana ekleme deneyimi gerçek cihaz üzerinde manuel kontrol gerektirir.
- **Gerçek HTTPS Hosting Doğrulaması**: Testler `http://127.0.0.1:4179/` (güvenli köken / loopback) üzerinde yapılmıştır; canlı internet dağıtımında HTTPS sertifikalı bir statik barındırıcı (GitHub Pages, Netlify, Cloudflare Pages, Vercel vb.) gereklidir.

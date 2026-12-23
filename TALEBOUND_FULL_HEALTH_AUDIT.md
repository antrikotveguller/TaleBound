# TaleBound — Kapsamlı Genel Sağlık, UI/UX, Çoklu Dil ve Performans Denetim Raporu

**Denetim Tarihi:** 23 Aralık 2026  
**Kapsam:** %100 Salt-Okunur Teknik Denetim — Bölüm 1 (Proje Genel Sağlığı), Bölüm 2 (Derleme, TypeScript, Lint ve Testler), Bölüm 7 (Masaüstü ve Mobil UI/UX), Bölüm 8 (Çoklu Dil / i18n ve Kaldırılmış Dil Kalıntıları), Bölüm 10 (Performans ve Kararlılık)  
**Kod Değişikliği:** 0 (hiçbir kaynak dosya değiştirilmedi, silinmedi veya yeniden düzenlenmedi)

---

## Yönetici Özeti ve Doğrulanmış Test / Derleme Sonuçları

| Kontrol | Komut | Sonuç | Notlar |
|---|---|---|---|
| TypeScript Statik Kontrol | `npx tsc --noEmit` (`v7.0.2`) | BAŞARILI (0 hata) | Strict derleme temiz |
| Lint | `npm run lint` (`tsc --noEmit`) | BAŞARILI (0 hata) | Ayrı ESLint kural seti `package.json` içinde tanımlı değil |
| Birim & Entegrasyon Testleri | `npm test -- --run` (Vitest) | 29/29 dosya, 198/198 test GEÇTİ (`26.37s`) | JSDOM uyarıları: IDB rollback mock uyarısı ve `HTMLMediaElement.pause()` |
| Production Build | `npm run build` (`vite build` v8.4.1) | BAŞARILI (`1.03s`, 2184 modül) | `theme-init.js` / `boot-guard.js` için klasik script bundle uyarısı; `dist/` içinde büyük ve çakışan logo/asset kopyaları mevcut |
| `node:test` Doğrudan Çalıştırma | `npx tsx --test src/utils/*.test.ts` | BAŞARISIZ (`vitest` runtime hatası) | Test dosyaları `vitest` import ettiği için `npx tsx --test` altında çalışmaz |
| Bağımlılık Güvenlik Denetimi | `npm audit --json` | BAŞARISIZ (`ENOLOCK`) | Depoda `package-lock.json` / `yarn.lock` / `pnpm-lock.yaml` yok |
| Canlı Tarayıcı (Headless Chromium) | `playwright-cli` (`1440×900` & `390×844`) | BAŞARILI | 0 console error, 0 4xx/5xx; 36 küçük dokunma hedefi (`<44px`), mobil başlık kırpılması (`TaleBo...`), sekme taşması/kırpılması (`Previe`) ve dil/katman çakışmaları saptandı |

---

## Bölüm 1 — Proje Genel Sağlık Bulguları

### HEALTH-01: `public/assets/aistudio/` içinde sahipsiz kullanıcı ekran görüntüsü `dist/` paketine sızıyor
- **Sorunun açıklaması:** `public/assets/aistudio/IMG_20261223_002725_dbfef235.jpg` (20.424 byte) kaynak kodda hiçbir yerde referans edilmemesine rağmen `public/` altında durmakta ve her production build sırasında `dist/assets/aistudio/` ile Service Worker precache listesine dahil edilmektedir.
- **Etkilenen dosya ve satırlar:** `public/assets/aistudio/IMG_20261223_002725_dbfef235.jpg` (tüm dosya); `vite.config.ts:138-181`
- **İlgili fonksiyon / bileşen:** `collectDistFiles` (`vite.config.ts:32-52`), Vite `public/` kopyalama mekanizması
- **Yeniden üretme adımları:**
  1. `grep -rn "IMG_20261223_002725" src index.html vite.config.ts` çalıştırın (0 eşleşme).
  2. `npm run build` çalıştırın ve `dist/assets/aistudio/` içeriğini listeleyin.
- **Kullanıcıya etkisi:** Son kullanıcıya giden üretim çıktısına gereksiz/alakasız bir ekran görüntüsü dosyası eklenir ve Service Worker isteğe bağlı önbelleğinde yer kaplar.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** `public/assets/aistudio/IMG_20261223_002725_dbfef235.jpg` dosyasını `public/` dizininden kaldırın (yalnızca çalışma/rapor geçmişine ait bir ek olduğu için).
- **Test edilip edilmediği:** Evet — `grep` ve dosya boyutu listesiyle doğrulandı.

### HEALTH-02: Çift Engine Intro logosu ve `src/assets/` içindeki 248 KB görselin `dist/` içine çift kopyalanması
- **Sorunun açıklaması:** Proje içinde iki farklı motor açılış logosu bulunmaktadır: Stüdyo içi `IntroSplash` ile `PlayerIntroScreens`, `public/assets/aistudio/file_00000000613081f4b608b01e3164ad37_19996972.png` (186.061 byte) dosyasını kullanırken, dışa aktarma modülü `src/assets/talebound-intro-logo.png?inline` dosyasını JS chunk (`dist/assets/talebound-intro-logo-CNQabv-e.js`, 248.13 kB) olarak inline gömmektedir. Üstelik `vite.config.ts` içindeki `copy-unbundled-src-assets` eklentisi `src/assets/` klasörünü ikinci kez `dist/src/assets/talebound-intro-logo.png` olarak kopyalamakta ve `sw.js` bu kopyayı precache etmektedir.
- **Etkilenen dosya ve satırlar:** `src/utils/introSequence.ts:3-9`, `src/utils/export/assetProcessor.ts:143`, `vite.config.ts:99-113`
- **İlgili fonksiyon / bileşen:** `copy-unbundled-src-assets` (`vite.config.ts:99-113`), `getEngineIntroLogoCandidates` (`src/utils/introSequence.ts:11-18`), `assetProcessor.ts:143`
- **Yeniden üretme adımları:**
  1. `npm run build` çıktısında `dist/assets/talebound-intro-logo-*.js` (248.13 kB) ile `dist/src/assets/talebound-intro-logo.png` dosyalarının ikisinin de üretildiğini görün.
  2. `src/utils/introSequence.ts:3-4` ile `src/utils/export/assetProcessor.ts:143` yollarını karşılaştırın.
- **Kullanıcıya etkisi:** Studio içi açılış animasyonu ile dışa aktarılan oyunun açılış logosu birbirinden farklı görünebilir; ayrıca production paket boyutu ~248 KB gereksiz büyür.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Tek bir kanonik engine logo varlığı belirleyin; logo JS içine `?inline` gömülüyorsa `dist/src/assets/` kopyalamasını veya gereksiz ikinci dosyayı kaldırın.
- **Test edilip edilmediği:** Evet — `npm run build` çıktısı ve `grep` ile doğrulandı.

### HEALTH-03: 4 adet referanssız `.node.ts` kopya dosyası ve 51 üretim-dışı kullanılmayan export
- **Sorunun açıklaması:** `src/utils/` altında yalnızca manuel Node CLI koşuları için bırakılmış, hiçbir uygulama modülü veya Vitest testi tarafından import edilmeyen 4 adet `.node.ts` paralel dosya kopyası (`appIdentity.node.ts`, `pwaBuilder.node.ts`, `menuLayout.node.ts`, `vnPlayerEngine.node.ts`) bulunmaktadır. Ayrıca 51 exported fonksiyon/sabit hiçbir yerde import edilmemektedir (ör. `GamePlayerModal.tsx:resolveEffectiveAudioForScene`, `legalContent.ts:LEGAL_PREAMBLE` vs. `LEGAL_PREAMBLE_AZ`, `indexedDb.ts:exportProjectBackup`, `pwaBuilder.ts:resolvePwaUiLabels`).
- **Etkilenen dosya ve satırlar:** `src/utils/appIdentity.node.ts`, `src/utils/export/pwaBuilder.node.ts`, `src/utils/menuLayout.node.ts`, `src/utils/vnPlayerEngine.node.ts`; `src/components/GamePlayerModal.tsx:126`; `src/db/indexedDb.ts`
- **İlgili fonksiyon / bileşen:** Statik modül grafiği ve `.node.ts` paralel test kopyaları
- **Yeniden üretme adımları:**
  1. `src/` altında `.node` importlarını tarayın (`0` import eşleşmesi).
  2. Export taramasıyla üretim ve testlerde hiç çağrılmayan 51 sembolü listeleyin.
- **Kullanıcıya etkisi:** Doğrudan runtime hatası üretmez; ancak `.ts` dosyalarında yapılan hata düzeltmelerinin `.node.ts` kopyalarıyla senkron dışı kalmasına ve kod tabanında bakım yüküne neden olur.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** Vitest çalıştırıcısı tüm kuralları kapsadığı için `.node.ts` kopyalarını silin veya gerçekten gerekliyse gerçek modülü import edecek şekilde sadeleştirin; yalnızca testlerde kullanılan yardımcıları (43 export) ayrı test helper/internal modülüne ayırın.
- **Test edilip edilmediği:** Evet — `tsx` ile tüm `src/` import/export grafiği taranarak doğrulandı (dairesel bağımlılık sayısı: `0`).

### HEALTH-04: `package.json` içinde geliştirme/build araçlarının `dependencies` altında tutulması ve `lint` eksikliği
- **Sorunun açıklaması:** `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite` ve `tailwindcss` paketleri `devDependencies` yerine runtime `dependencies` içinde listelenmiştir. Ayrıca `npm run lint` yalnızca `tsc --noEmit` çalıştırmakta, ESLint/React Hooks kuralları veya kullanılmayan değişken/import denetimi uygulanmamaktadır.
- **Etkilenen dosya ve satırlar:** `package.json:12, 16-35`
- **İlgili fonksiyon / bileşen:** `scripts.lint`, `dependencies`
- **Yeniden üretme adımları:** `package.json` dosyasını inceleyin; `eslint` paketi ve config dosyası olmadığını gözlemleyin.
- **Kullanıcıya etkisi:** Yanlış bağımlılık sınıflandırması ve hook bağımlılığı / ölü kod / erişilebilirlik ihlallerinin CI aşamasında yakalanamaması.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** Build/bundler paketlerini `devDependencies` altına taşıyın, lockfile oluşturun ve `eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-jsx-a11y` ekleyin.
- **Test edilip edilmediği:** Evet — `package.json` ve `npm run lint` çalıştırılarak doğrulandı.

---

## Bölüm 2 — Derleme ve Test Bulguları

### BUILD-01: Test dosyalarının `vitest` bağımlılığı nedeniyle `tsx --test` / `node:test` ile çalışamaması
- **Sorunun açıklaması:** Test dosyaları (`src/utils/vnPlayerEngine.test.ts`, `menuLayout.test.ts`, `pwaBuilder.test.ts` vb.) doğrudan `vitest` paketinden `describe`/`it`/`expect` import etmektedir. Bu dosyalar `npx tsx --test` altında çalıştırıldığında `TypeError: Cannot read properties of undefined (reading 'config')` hatasıyla çöker; yalnızca `npm test` (`vitest run`) ile geçerler.
- **Etkilenen dosya ve satırlar:** `src/utils/*.test.ts` (29 test dosyası)
- **İlgili fonksiyon / bileşen:** Vitest test suite (`package.json:13`)
- **Yeniden üretme adımları:** `npx tsx --test src/utils/vnPlayerEngine.test.ts` komutunu çalıştırın.
- **Kullanıcıya etkisi:** Geliştirici ortamında saf `node:test` koşusu bekleyen otomasyonlar başarısız olur; öte yandan `npm test` (Vitest) 198/198 testi başarıyla tamamlar.
- **Önem seviyesi:** `INFO`
- **Önerilen düzeltme:** Tüm dokümantasyon/CI betiklerinde `npm test` (`vitest run`) komutunu standart olarak belirtin ve artık kullanılmayan `.node.ts` yan dosyalarını kaldırın.
- **Test edilip edilmediği:** Evet — hem `npx tsx --test` (hata alındı) hem `npm test -- --run` (29 dosya / 198 test geçti) ile doğrulandı.

---

## Bölüm 7 — Masaüstü ve Mobil UI/UX Bulguları

### UI-01: Mobilde (`390×844`) `AppIdentityEditorModal` sekme etiketi `"Previe"` olarak kesiliyor
- **Sorunun açıklaması:** `AppIdentityEditorModal` içindeki 3 sekme (`Identity & Colors`, `Icons & Visuals`, `Preview & Simulation`) mobil `390×844` genişlikte tek satıra sığmadığı için son sekme başlığı `"Previe"` şeklinde kesilmekte ve yatay kaydırma veya satır sarmalaması düzgün görünmemektedir.
- **Etkilenen dosya ve satırlar:** `src/components/appIdentity/AppIdentityEditorModal.tsx` (sekme başlığı çubuğu)
- **İlgili fonksiyon / bileşen:** `AppIdentityEditorModal` tab navigation
- **Yeniden üretme adımları:**
  1. Tarayıcıyı `390×844` mobil boyuta getirin (UI dili `en`).
  2. Adım 5 üzerinden **Open Identity Editor** butonuna tıklayın.
  3. Sekme çubuğunun sağ kenarında 3. sekmenin `"Previe"` biçiminde kırpıldığını görün.
- **Kullanıcıya etkisi:** Mobil kullanıcılar üçüncü sekmenin tam adını okuyamaz ve dokunma alanı daralır.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Sekme çubuğuna `overflow-x-auto` ile tam dokunma genişliği (`shrink-0`) verin veya küçük ekranlarda yalnızca kısa etiket / 3 sütunlu sarmalanabilir grid kullanın.
- **Test edilip edilmediği:** Evet — Headless Chromium `390×844` canlı ekran görüntüsü (`.playwright-cli/audit-app-identity-mobile.png`) ile doğrulandı.

### UI-02: Mobilde (`390×844`) Studio Header marka adı `"TaleBo..."` olarak kırpılıyor ve 36 kontrol `<44px`
- **Sorunun açıklaması:** `390×844` mobil genişlikte üst çubuktaki **Preview Game**, **Fullscreen** ve **Menu** butonları sağ tarafta fazla yer kapladığı için sol taraftaki uygulama adı `"TaleBound"` (`scrollWidth: 71`, `clientWidth: 62`) üç noktayla `"TaleBo..."` olarak kırpılmaktadır. Ayrıca masaüstü ve mobil ilk ekranda 36 etkileşimli kontrolün bounding box ölçüsü WCAG 2.5.5 / mobil erişilebilirlik alt sınırı olan `44×44px` altındadır (ör. `Preview Game` `32px`, `Fullscreen` `34px`, `Menu` `34px`, `Media & Folders` `30px`, `Reset to Template Defaults` `16px`, renk seçiciler `32×28px`).
- **Etkilenen dosya ve satırlar:** `src/components/StudioHeader.tsx:160-280`, `src/components/steps/StepThemeEditor.tsx`
- **İlgili fonksiyon / bileşen:** `StudioHeader`, tema renk/sıfırlama butonları
- **Yeniden üretme adımları:**
  1. `390×844` görünümünde açılışı geçin ve `header` sol üst köşeyi inceleyin.
  2. `getBoundingClientRect()` ile buton yüksekliklerini ölçün.
- **Kullanıcıya etkisi:** Marka adı mobilde kesilir; parmakla dokunmada küçük butonlar (`16px`–`34px`) yanlış dokunmalara yol açar.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Dar ekranlarda üst çubuktaki **Preview Game** buton metnini kompaktlaştırın (ikon + kısa etiket veya menüye taşıyın), marka metnine `shrink-0` alanı açın ve tüm dokunulabilir butonlara mobilde `min-h-11` (`44px`) dokunma dolgusu uygulayın.
- **Test edilip edilmediği:** Evet — `playwright-cli` DOM ölçümü (`clipped: [{text:"TaleBound", sw:71, cw:62}]`) ve `390×844` ekran görüntüsüyle doğrulandı.

### UI-03: `IntroSplash` solma (`opacity-0`) aşamasında arka içerik alttan görünürken sabit `"Skip →"` butonu Header `"Menu"` butonunun üstüne biniyor
- **Sorunun açıklaması:** `IntroSplash` `fixed inset-0 z-50` üzerinde sağ üstte (`top-6 right-6`) bir `Skip` butonu konumlandırıyor. Solma animasyonu başladığında (`isExiting ? 'opacity-0' : 'opacity-100'`) arka plandaki tüm Studio arayüzü şeffaflaşarak görünür hale gelirken, `"Skip →"` kutusu tam olarak `StudioHeader` içindeki `"Menu"` butonunun üzerine binmektedir.
- **Etkilenen dosya ve satırlar:** `src/components/IntroSplash.tsx:66-88`
- **İlgili fonksiyon / bileşen:** `IntroSplash`
- **Yeniden üretme adımları:**
  1. `http://localhost:3000/` adresini `1440×900` boyutunda açın ve 2.7s sonrası solma anında veya ekran görüntüsünde sağ üst köşeyi inceleyin.
- **Kullanıcıya etkisi:** Geçiş sırasında görsel çakışma oluşur ve kullanıcı alt katmandaki menü butonunun açıldığını sanıp `Skip`'e veya tersine tıklayabilir.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** `isExiting` true olduğunda konteynere `pointer-events-none` ekleyin ve `Skip` butonunun da aynı anda solup görünmez olmasını garantileyin; sahne altı arka planın animasyon boyunca opak kalmasını koruyun.
- **Test edilip edilmediği:** Evet — `playwright-cli` canlı ekran görüntüsü (`1440×900`) ile doğrulandı.

### UI-04: Mobil (`390×844`) portre modunda `16:9` GamePlayerModal sahnesi ekranın ortasında ~%24 yüksekliğe sıkışıyor ve metin/butonlar küçülüyor
- **Sorunun açıklaması:** `ScaledStageFrame` projenin çözünürlüğünü (`1280×720`) CSS `transform: scale(...)` ile orantılı küçülttüğü için `390×844` dikey mobil ekranda oyun sahnesi ~`366×206px` boyutuna iner. Sahne içi diyalog butonları (`Back`, `History`, `Auto`, `Skip`, `Menu`, `Finish Story`) ekranda ~`16px` yüksekliğe kadar küçülür ve ekranın üst/alt ~%65'i boş siyah alan olarak kalır.
- **Etkilenen dosya ve satırlar:** `src/components/GamePlayerModal.tsx:1338-1345`, `src/components/ScaledStageFrame.tsx`, `src/components/player/PlayerSceneView.tsx:192-194, 417-518`
- **İlgili fonksiyon / bileşen:** `ScaledStageFrame`, `PlayerSceneView`
- **Yeniden üretme adımları:**
  1. `390×844` mobil pencerede **Preview Game → Start Game** tıklayın.
  2. Sahne altındaki diyalog kutusu ve hızlı eylem butonlarının gerçek piksel boyutlarını inceleyin.
- **Kullanıcıya etkisi:** Telefonda dikey tutuşta `16:9` oyun metinleri ve dokunma hedefleri çok küçülerek okunması ve basılması zorlaşır.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Export runtime'daki `viewport` veya dar portre ekranlar için kullanıcıya "Yatay çevir" ipucu veya alt kontrol barını sahne dışına/altına esneten isteğe bağlı mobil ergonomik düzen modu sunun.
- **Test edilip edilmediği:** Evet — `390×844` canlı `GamePlayerModal` sahne ekran görüntüsüyle doğrulandı.

---

## Bölüm 8 — Çoklu Dil (i18n) ve Kaldırılmış Dil Kalıntıları

### I18N-01: `BetaWelcomeModal` UI dili ne olursa olsun her zaman Türkçe ve `lang="tr"` açılıyor
- **Sorunun açıklaması:** Stüdyo UI dili `en`, `az`, `ru`, `es`, `fr` veya `ja` seçili olsa bile açılıştan hemen sonra çıkan `BetaWelcomeModal` `lang="tr"` niteliğini ve sabit Türkçe metinleri (`"TaleBound — Beta Sürümü"`, `"Hata Bildirimi ve İletişim"`, `"Kapat"`) göstermektedir.
- **Etkilenen dosya ve satırlar:** `src/components/BetaWelcomeModal.tsx:110, 138-326`, `src/components/ModalsAndHeader.test.tsx:353`
- **İlgili fonksiyon / bileşen:** `BetaWelcomeModal`
- **Yeniden üretme adımları:**
  1. Stüdyo UI dilini İngilizce (`en`) yapın ve sayfayı yenileyin.
  2. Splash sonrasında açılan Beta modalının `lang="tr"` ve Türkçe metinle göründüğünü doğrulayın.
- **Kullanıcıya etkisi:** Türkçe bilmeyen kullanıcılar açılışta zorunlu olarak anlamadıkları bir karşılama penceresiyle karşılaşır.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** `BetaWelcomeModal` metinlerini 7 çekirdek i18n sözlüğüne (`tr/az/en/ru/es/fr/ja`) bağlayın ve `lang={lang}` geçin.
- **Test edilip edilmediği:** Evet — Headless Chromium DOM denetimi (`htmlLang: "en"`, `betaLangAttr: "tr"`, `betaHeading: "TaleBound — Beta Sürümü"`) ile doğrulandı.

### I18N-02: `coverageAudit.ts` tarafından da belgelenen 300+ çevrilmemiş / Türkçe-only metin bloğu
- **Sorunun açıklaması:** 7 çekirdek UI sözlüğü (`tr/az/en/ru/es/fr/ja`) tam `1201/1201` anahtar eşitliğine (`0` eksik, `0` boş) sahip olsa da UI dışı/yarı-sabit katmanlarda çok sayıda lokalize edilmemiş metin vardır:
  - **189 Türkçe hata/validasyon mesajı** (`indexedDb.ts` 70, `zipSecurity.ts` 35, `projectValidation.ts` 27, `mediaProcessor.ts` 17, `imageMetadataStripper.ts` 10, `backupSecurityConfig.ts` 8 vb.).
  - **`legalContent.ts` (`107` dize):** Yalnızca `tr` ve `az` için tam içerik var; `en/ru/es/fr/ja` dillerinde hukuki metinler Türkçe fallback ile gösteriliyor.
  - **`MainMenuLayoutEditor.tsx` (15+ sabit İngilizce UI dizesi):** `"Align Left"`, `"Distribute X"`, `"L:/R:/T:/B:/CX:/CY:"`, `"X (%)"`, `"W (%)"`, `"Anchor (9-point)"`, `"Desktop"`/`"Tablet"`/`"Mobile"` vb.
  - **`SceneCharacterMotionPanel.tsx:749, 768`:** `"Konum A"` ve `"Konum B"` sabit Türkçe varsayılanlar.
  - **`PlayerIntroScreens.tsx`:** `"TaleBound Engine Intro"`, `"Visual Novel Engine"`, `"TaleBound pixel art logo"` sabit İngilizce.
  - **`genreTemplates.ts`:** 12 adet `AVAILABLE_FONTS` Türkçe `categoryLabel` dizesi.
  - **Adım 5 ve AppIdentity bayat/tutarsız metinler:** `exporter.subheading` hâlâ yalnızca "single HTML file or ZIP package" diyor (PWA'dan söz etmiyor); `appIdentity.futureNote` (`src/i18n/*.ts:1229`) ise hâlâ `"PWA packaging and export are not performed in this stage"` diyor oysa aynı uygulamada Adım 5 PWA Export mevcut.
- **Etkilenen dosya ve satırlar:** `src/i18n/coverageAudit.ts:1-470`, `src/data/legalContent.ts`, `src/components/steps/MainMenuLayoutEditor.tsx:687-1085`, `src/components/steps/scene/SceneCharacterMotionPanel.tsx:749, 768`, `src/components/player/PlayerIntroScreens.tsx`, `src/i18n/*.ts:1229`
- **İlgili fonksiyon / bileşen:** i18n kapsam denetimi ve sabit dizeler
- **Yeniden üretme adımları:** `src/components/steps/MainMenuLayoutEditor.tsx` dosyasını Türkçe UI'da açın veya `legalContent.ts` dosyasını İngilizce UI'da inceleyin.
- **Kullanıcıya etkisi:** Aynı ekranda 2–3 farklı dil (ör. Türkçe + İngilizce) karışımı görülür; hatalı ZIP/JSON yüklemede İngilizce/Japonca kullanıcılar Türkçe teknik hata alır.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Backend/security modüllerinden i18n key + parametre döndürün; `MainMenuLayoutEditor`, `SceneCharacterMotionPanel`, `PlayerIntroScreens` ve `legalContent.ts` metinlerini 7 dile tamamlayın; bayat PWA uyarı metinlerini güncelleyin.
- **Test edilip edilmediği:** Evet — `tsx` anahtar eşitlik scripti ve kaynak kod taramasıyla doğrulandı.

### I18N-03: Eski çok-dilli Türkî dil sisteminden kalan yetim anahtarlar ve `turkicLanguages.ts` kalıntısı
- **Sorunun açıklaması:** Stüdyo arayüzü 7 çekirdek dilde birleştirilmiş olmasına rağmen `src/i18n/*.ts` içinde `DEPRECATED_ORPHAN_KEYS` olarak listelenen `settingsModal.turkicLanguagesHeading` / `turkicLanguagesHint` anahtarları, `index.html:31` içindeki `Noto+Sans+Old+Turkic` font yüklemesi ve yalnızca RTL yön kontrolü için tüm UI katmanınca import edilen `src/data/turkicLanguages.ts` dosyası yaşamaya devam etmektedir.
- **Etkilenen dosya ve satırlar:** `src/i18n/coverageAudit.ts:15-50`, `src/data/turkicLanguages.ts:1-63`, `index.html:31`
- **İlgili fonksiyon / bileşen:** `getLanguageDirection`, `isRtlLanguageCode` (`src/data/turkicLanguages.ts`)
- **Yeniden üretme adımları:** `src/data/turkicLanguages.ts` importlarını `grep` ile arayın; yalnızca RTL fonksiyonları için kullanıldığını görün.
- **Kullanıcıya etkisi:** İşlevsel bozulmaya yol açmaz ancak kafa karıştırıcı dosya isimlendirmesi (`turkicLanguages.ts` içinde Arapça/İbranice/Urduca RTL kodları tutuluyor) ve gereksiz Google Font isteği yaratır.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** RTL yardımcılarını `src/utils/gameLanguages.ts` içine taşıyın, kullanılmayan `turkicLanguagesHeading`/`Hint` anahtarlarını kaldırın ve `Old Turkic` fontunu yalnızca gerektiğinde yükleyin.
- **Test edilip edilmediği:** Evet — `grep` ve dosya incelemesiyle doğrulandı.

---

## Bölüm 10 — Performans ve Kararlılık Bulguları

### PERF-01: `MainMenuLayoutEditor` sürükleme/yeniden boyutlandırma sırasında her `pointermove` karesinde üst proje state'ini yeniden yazıyor
- **Sorunun açıklaması:** `MainMenuLayoutEditor.tsx:385` içinde `handlePointerMoveStage` her fare/dokunmatik piksel hareketinde doğrudan `onUpdateMainMenu(...)` çağırarak üst `App` state'ini, önizlemeleri ve auto-save debounce zamanlayıcısını tetikler (`useBufferedRange` patterni burada uygulanmamıştır).
- **Etkilenen dosya ve satırlar:** `src/components/steps/MainMenuLayoutEditor.tsx:342-393`
- **İlgili fonksiyon / bileşen:** `handlePointerMoveStage`, `handlePointerUpStage`
- **Yeniden üretme adımları:** Çok sayıda öğe ve arka plan efekti açıkken Koordinat Editörü'nde bir butonu hızlıca sürükleyin.
- **Kullanıcıya etkisi:** Düşük güçlü cihazlarda/tabletlerde sürükleme sırasında gereksiz React yeniden render'ları ve frame düşüşü yaşanabilir.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** Sürükleme süresince geçici koordinatları lokal draft state veya `requestAnimationFrame` içinde tutup `pointerup` anında `onUpdateMainMenu` ile tek commit yapın.
- **Test edilip edilmediği:** Statik kod analizi ile doğrulandı (yüksek yükte FPS ölçümü yapılmadı).

### PERF-02: ObjectURL / Timer / Dither Cache yaşam döngüsü büyük oranda güvenli, tek küçük açık nokta dışa aktarımda toplu bellek tutumu
- **Sorunun açıklaması:** `useProcessedVisual.ts`, `GamePlayerModal.tsx` ve `ditherCache.ts` ObjectURL revoke ve Worker temizliğini doğru yönetmektedir (`URL.revokeObjectURL` setTimeout 1000ms ile blob indirmelerde kullanılıyor). Ancak `exportSingleHtmlGame` büyük medya dosyalarını eşzamanlı olmasa da Base64 string olarak bellek içinde birleştirdiği için medya toplamı yüksek projelerde mobil tarayıcı sekmesini zorlayabilir (`StepPreviewAndExport` bu konuda uyarı gösterse de işlem tamamen RAM içi string birleştirme yapar).
- **Etkilenen dosya ve satırlar:** `src/hooks/useProcessedVisual.ts:1-112`, `src/utils/ditherCache.ts:1-873`, `src/utils/gameExporter.ts:1-708`
- **İlgili fonksiyon / bileşen:** `exportSingleHtmlGame`, `ditherCache` LRU & Web Worker havuzu
- **Yeniden üretme adımları:** Çoklu yüksek boyutlu ses/görsel dosyasıyla Single HTML export alın.
- **Kullanıcıya etkisi:** Çok büyük projelerde (`>40 MB`) Single HTML dışa aktarımı mobilde yavaşlayabilir veya OOM riski doğurabilir; ZIP/PWA modu bu riski büyük ölçüde azaltır.
- **Önem seviyesi:** `INFO`
- **Önerilen düzeltme:** `>60 MB` tek HTML ihracında `Blob` parçaları üzerinden indirme yaparak tek büyük ara string kopyasını azaltın.
- **Test edilip edilmediği:** Kod incelemesi ile doğrulandı (çok büyük `>100 MB` medya stres testi yerel JSDOM'da çalıştırılmadı).

---

## Yerel Ortamda / Headless Chromium'da Test Edilemeyen Alanlar

1. **Çok Büyük Medya (`100+ MB`) ve ZIP Bombası Bellek Stresi:** JSDOM ve mevcut sandbox bellek sınırı altında gerçek yüzlerce MB'lık `.talebound.zip` / HTML dışa aktarma stres testi yapılmadı.
2. **Gerçek Çoklu Dokunmatik (iOS/Android Safari/Chrome) Pinch & Drag Hissi:** Masaüstü Chromium `390×844` görünümü test edildi; gerçek fiziksel mobil ekranda parmakla sürükleme gecikmesi test edilmedi.
3. **Ağ Üzerinden `npm audit` Zafiyet Taraması:** Lockfile bulunmadığı için (`ENOLOCK`) transitive bağımlılık CVE taraması yapılamadı.

---

## Önceliklendirilmiş Düzeltme Yol Haritası

1. **HIGH:** `I18N-01` — `BetaWelcomeModal` bileşenini 7 UI diline bağlayın ve hardcoded `lang="tr"` niteliğini kaldırın.
2. **MEDIUM:** `HEALTH-01` & `HEALTH-02` — Sahipsiz kullanıcı ekran görüntüsünü `public/assets/aistudio/` altından temizleyin; çift motor açılış logosunu ve `dist/src/assets/` mükerrer kopyasını tekilleştirin.
3. **MEDIUM:** `UI-01`, `UI-02`, `UI-04` — Mobil `390×844` görünümünde `AppIdentityEditorModal` sekme taşmasını, `StudioHeader` marka kırpılmasını, `<44px` dokunma hedeflerini ve portre `GamePlayerModal` ergonomisini düzeltin.
4. **MEDIUM:** `I18N-02` — `MainMenuLayoutEditor`, `SceneCharacterMotionPanel`, `PlayerIntroScreens`, `legalContent.ts`, hata/validasyon mesajları ve bayat PWA metinlerini 7 dile tamamlayın.
5. **LOW / INFO:** `HEALTH-03`, `HEALTH-04`, `UI-03`, `I18N-03`, `PERF-01`, `PERF-02`, `BUILD-01` — `.node.ts` paralel dosyalarını, `package.json` `devDependencies` yerleşimini, `IntroSplash` solma çakışmasını ve sürükleme commit performansını iyileştirin.

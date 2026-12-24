# TaleBound — Görsel Tasarım Sadeleştirmesi ve Çözünürlük Merkezileştirme Raporu

## 1. Özet
1. adımdaki hazır tür şablonları kaldırıldı, bölüm başlığı ve açıklaması **"Görsel Tasarım"** olarak güncellendi ve oyun çözünürlüğü ile en-boy oranı ayarları yalnızca **2. Ana Menü** ekranında düzenlenebilir olacak şekilde tek merkezde toplandı. Mevcut kullanıcı temaları, renk/yazı tipi özelleştirmeleri, kayıtlı proje çözünürlükleri ve dışa aktarma özellikleri korundu.

## 2. Kaldırılan Bileşenler, Alanlar ve Kontroller
- **1. Adım (`StepThemeEditor.tsx`)**:
  - "Hazır Tür Şablonları" başlığı.
  - Tüm hazır tür şablon kartları (Korku, Komedi, Dram ve diğerleri), açıklamaları, font etiketleri ve örnek renk paletleri.
  - "Şablon Varsayılanına Sıfırla" butonu.
  - `onSelectGenre` prop'u, `handleChooseTemplate` işleyicisi, `activeTemplate` değişkeni ve kullanılmayan `GENRE_TEMPLATES`, `getGenreTemplate`, `GenreId`, `RotateCcw` importları.
  - Şablon bölümünden kalan üst kenarlık ve dikey boşluk (`border-t pt-6`).
- **Durum Yönetimi (`useTaleboundProject.ts`, `App.tsx`)**:
  - Artık hiçbir yerde çağrılmayan `replaceTheme` fonksiyonu ve `App.tsx` içindeki bağlantısı kaldırıldı.
- **Yinelenen Çözünürlük Seçim Kontrolleri**:
  - **5. Önizleme ve Export (`StepPreviewAndExport.tsx`)**: 4 butonlu düzenlenebilir çözünürlük seçim kartı ve `onChangeResolution` prop'u kaldırıldı; yerine yalnızca aktif çözünürlüğü gösteren salt okunur bilgi satırı (`data-testid="export-resolution-readonly"`) eklendi.
  - **3. Sahne Düzenleyici (`StepSceneEditor.tsx`)**: `#scene-editor-resolution` açılır listesi ve `onChangeResolution` prop'u kaldırıldı; yerine salt okunur rozet (`data-testid="scene-resolution-readonly"`) eklendi.
  - **Canlı Önizleme (`LivePreviewPanel.tsx`)**: Düzenlenebilir çözünürlük açılır listesi ve `onChangeResolution` prop'u kaldırıldı; mevcut salt okunur çözünürlük rozeti (`genişlik×yükseklik · oran`) korundu.
- **Kullanılmayan Çeviri Anahtarları (7 dilde)**:
  - `stepTheme.presetsHeading`, `stepTheme.resetPreset`
  - `exporter.resolutionCardTitle`, `exporter.resolutionCardDesc`

## 3. Değiştirilen Dosyalar
- `src/components/steps/StepThemeEditor.tsx`
- `src/components/steps/StepPreviewAndExport.tsx`
- `src/components/steps/StepSceneEditor.tsx`
- `src/components/LivePreviewPanel.tsx`
- `src/hooks/useTaleboundProject.ts`
- `src/App.tsx`
- `src/i18n/tr.ts`, `src/i18n/az.ts`, `src/i18n/en.ts`, `src/i18n/es.ts`, `src/i18n/fr.ts`, `src/i18n/ru.ts`, `src/i18n/ja.ts`
- `src/i18n/azLocalization.test.tsx`
- `src/components/steps/StepPreviewAndExport.test.tsx`
- `src/components/steps/StepThemeEditor.test.tsx` (yeni test dosyası)

## 4. Başlık ve Metin Güncellemeleri (Türkçe & 7 Dil)
- **1. Adım başlığı (`stepTheme.heading`)**: `Tür ve Tema Şablonu` → **`Görsel Tasarım`**
- **1. Adım açıklaması (`stepTheme.subheading`)**: **`Hikâyenizin görsel kimliğini oluşturun. Yazı tipini, diyalog kutusunu ve renkleri kendi tasarımınıza göre düzenleyin.`**
- **Adım çubuğu (`steps.items.s1Title`)**: `Tür ve Tema` → **`Görsel Tasarım`**
- **Özet kart başlığı (`summary.themeCardTitle`)**: `1. Tür ve Tema Ayarları` → **`1. Görsel Tasarım Ayarları`**
- **Canlı önizleme alt başlığı (`preview.subtitleTheme`)**: Şablon adı kaldırıldı → **`Diyalog ve tipografi görünümü`**
- Diğer 6 dil (`az`, `en`, `es`, `fr`, `ru`, `ja`) aynı yapıda güncellendi.

## 5. Tek Çözünürlük Ayar Merkezi
- **Tek düzenleme noktası**: **`1. Görsel Tasarım`** (`src/components/steps/StepThemeEditor.tsx`) — `onChangeResolution={setResolution}` yalnızca burada bağlıdır (kullanıcı talebiyle 2. Ana Menü ekranından buraya taşındı).
- **Salt okunur görüntüleme**: Canlı Önizleme rozeti, 3. Adım Sahne Düzenleyici rozeti, 4. Adım Hazırlık Özeti satırı ve 5. Adım Önizleme & Export bilgi satırı.
- **Tek veri kaynağı**: Tüm ekranlar ve dışa aktarma modülleri (HTML, ZIP, PWA) doğrudan `project.resolution` / `getResolutionSpec(project.resolution)` değerini kullanır.

## 6. Korunan Özellikler ve Veriler
- `src/data/genreTemplates.ts` içindeki `createDefaultProject`, `GENRE_TEMPLATES` ve `getGenreTemplate` ile `theme.genreId` alanı (varsayılan arka plan oluşturma ve proje şema uyumluluğu için) korundu.
- 1. adımdaki tüm gerçek özelleştirme kontrolleri korundu:
  - Yazı tipi seçici
  - Diyalog kutusu kenarlık stili
  - Diyalog kutusu opaklığı
  - Arka plan, kenarlık, metin ve vurgu renkleri
  - Daktilo yazı efekti, tuş sesi ve hız ayarları
- Kayıtlı projelerin mevcut tema ve çözünürlük değerleri silinmeden veya sıfırlanmadan korunur.
- 5. adımdaki tek PWA dışa aktarma bölümü (`PwaExportCard`), Standalone PWA, Offline-ready PWA, PWA ZIP paketi ve Uygulama Kimliği akışı aynen çalışmaktadır.

## 7. Test ve Doğrulama Sonuçları
- **TypeScript (`tsc --noEmit` / `lint_applet`)**: Başarılı (0 hata).
- **Production build (`npm run build` / `compile_applet`)**: Başarılı (`vite build` 1.06s).
- **Birim & Bileşen testleri (`vitest`)**: 31/31 test dosyası, 215/215 test geçti (düzeltilen `StepThemeEditor.test.tsx` dahil: 3/3 geçti).
- **Node mantık testleri (`tsx --test`)**: 17/17 test geçti (`appIdentity`, `menuLayout`, `vnPlayerEngine`).
- **Tarayıcı doğrulaması (Headless Chromium)**:
  - **Masaüstü (`1440×900`)**: 1. adımda "Visual Design" (ve ilgili yerelleştirme) altında hazır tür şablonu veya sıfırlama butonu yok; 2. adımda çözünürlüğü `1600 × 900` olarak seçince canlı önizleme rozeti anında `1600×900 · 16:9` oldu; 3. adımda `#scene-editor-resolution` yok, salt okunur rozet görünüyor; 5. adımda `Game Resolution 1600 × 900 · 16:9 HD+` salt okunur satırı görünüyor, yinelenen çözünürlük butonu yok (`dupResButtons: 0`), tek PWA kartı var (`pwaCards: 1`).
  - **Mobil (`390×844`)**: 1. ve 5. adımda yatay taşma yok (`scrollWidth: 390 === innerWidth: 390`).
  - **Konsol**: 0 hata, 0 uyarı.

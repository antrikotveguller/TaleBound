# TaleBound — Ana Menü Koordinat ve Yerleşim Editörü Raporu

## 1. Özet
TaleBound ana menü öğelerinin serbestçe konumlandırılması, boyutlandırılması, katman sırasının (Z) ayarlanması ve dışa aktarılan bağımsız HTML/ZIP oyunlarda aynı yerleşimle çalıştırılması için uçtan uca bir koordinat ve yerleşim editörü geliştirilmiştir.

## 2. Eklenen ve Güncellenen Dosyalar
- **`src/utils/menuLayout.ts` (Yeni)**: Saf (pure) koordinat ve yerleşim motoru.
  - `clampMenuZ()` (`-100..100` güvenli katman sınırı)
  - `snapValueToGrid()` (yapılandırılabilir ızgara adımı: `8, 10, 16, 20, 25, 40, 50 px`)
  - `resolveMenuElementRectPx()` ve `convertRectPxToCoords()` (çapa + birim <-> piksel çift yönlü dönüşüm)
  - `alignMenuElements()` (`left`, `right`, `center-x`, `top`, `bottom`, `center-y`, `distribute-x`, `distribute-y`; kilitli öğeler korunur)
  - `computeMenuElementCssBox()` (responsive `%` CSS konumlandırma ve güvenli Z-index)
  - `sanitizeMenuLayout()` (prototip kirliliği ve geçersiz kimlik koruması, tekilleştirme, sınır kırpma)
- **`src/components/steps/MainMenuLayoutEditor.tsx` (Yeni)**: Tam ekran etkileşimli görsel editör.
  - Üst yatay ve sol dikey cetveller, ızgara çizgileri, merkez çizgileri ve canlı kenar/merkez mesafe göstergeleri (`L / R / T / B / CX / CY` px)
  - Fare ve dokunmatik ekran uyumlu sürükleme (`setPointerCapture`, `touch-action: none`) ve yeniden boyutlandırma tutamacı
  - `Shift+Click` ile çoklu seçim, grup sürükleme ve hizalama/dağıtma araç çubuğu
  - Sayısal `X`, `Y`, `Z`, `W`, `H` alanları, `%` / `px` / `center` birim seçici ve 9 noktalı çapa (`anchor`) ızgarası
  - `+ Özel Öğe Ekle` (etiket + tıklama eylemi: `play`, `continue`, `new-game`, `load`, `settings`, `gallery`, `about`, `quit`, `none`)
  - Katman listesi (Z değeri, görünürlük ve kilit durumu)
  - `Masaüstü` / `Tablet` (`1024×768`) / `Mobil` (`393×852`) canlı önizleme, `Geri Al / İleri Al` ve `Varsayılana Sıfırla`
- **`src/components/steps/StepMainMenuEditor.tsx` (Güncellendi)**: Koordinat editörü başlatma kartı, özel yerleşim açma/kapama anahtarı, `Devam Et` / `Yeni Oyun` / `Yükle` / `Galeri` / `Çıkış` düğme görünürlükleri, `Otomatik Kayıt` anahtarı ve logo görseli seçimi eklendi.
- **`src/types/project.ts` & `src/utils/projectValidation.ts` (Güncellendi)**: `MenuAnchor`, `MenuCoordUnit`, `MenuElementKind`, `MenuElementAction`, `MenuElementLayout`, `MainMenuLayoutConfig` tipleri ve temizleme (sanitization) kuralları eklendi.
- **`src/components/player/PlayerMainMenu.tsx` (Güncellendi)**: `menuLayout.enabled` açıkken her görünür öğeyi `computeMenuElementCssBox()` ve `zIndex` ile render eder. Cetvel, ızgara, kılavuz ve sürükleme tutamaçları **yalnızca editörde** görünür.
- **`src/utils/export/htmlBuilder.ts`, `exportStyles.ts`, `runtime/runtimeMediaAndRouting.ts`, `runtime/runtimeRenderer.ts` (Güncellendi)**: Bağımsız HTML/ZIP dışa aktarımına `menuLayout` verisi ve aynı `tbComputeMenuElementCss()` hesaplaması eklendi. Export çıktısında cetvel/ızgara/kılavuz CSS veya DOM öğesi yer almaz.
- **`src/i18n/*` & `src/utils/export/runtimeLabels.ts` (Güncellendi)**: 7 dil (`tr`, `az`, `en`, `es`, `fr`, `ru`, `ja`) tam uyumlu hale getirildi (Azerbaycanca sözlükte doğal `Xətkeş`, `Şəbəkə`, `Bələdçi` terminolojisi korundu).
- **`src/utils/menuLayout.node.ts` & `src/utils/menuLayout.test.ts` (Yeni)**: Birim testleri eklendi.

## 3. Koordinat ve Responsive Konumlandırma Mimarisi
- Her öğe `anchor` (9 nokta), `unit` (`percent`, `px`, `center`), `x`, `y`, `z` (`-100..100`), `widthPct` (`4..100`) ve `heightPct` (`3..100`) değerleriyle saklanır.
- Hem React önizleyici hem de dışa aktarılan HTML çalışma zamanı aynı piksel çözümleme ve `%` dönüştürme formülünü kullanır.
- Dar ekranlarda (`393×852`) okunabilirlik ve dokunmatik erişilebilirlik için minimum genişlik (`widthPct >= 20` ise `120px`, diğerlerinde `72px`), minimum yükseklik (`28px`) ve yumuşak kenar kırpma uygulanır.

## 4. Doğrulama Sonuçları
- **`node:test`**: `src/utils/menuLayout.node.ts` — **6/6 test geçti**.
- **Vitest**: `src/utils/menuLayout.test.ts`, `src/components/GamePlayerModal.test.tsx` ve `src/utils/exportRuntimeBrowser.test.ts` — tüm testler geçti; dışa aktarılan HTML'de `zIndex`, özel öğeler ve cetvel/ızgara sızmaması doğrulandı.
- **TypeScript & Build**: `tsc --noEmit` ve `compile_applet` hatasız geçti.
- **Gerçek Tarayıcı (Headless Chromium)**: Masaüstü (`1440×900`) ve editör içi Mobil (`393×852`) görünümlerinde cetveller, ızgara, mesafe göstergeleri, katman listesi ve 9 nokta çapa paneli görsel olarak incelendi; konsolda 0 hata ve 0 uyarı görüldü. Görsel inceleme sonrası mobil minimum düğme genişliği `120px` olarak iyileştirildi.
- **Kapsam Notu**: Bağımsız dışa aktarılan HTML dosyası, `introSequence.ts` içindeki Vite `import.meta.env.BASE_URL` bağımlılığı nedeniyle Chromium yerine JSDOM ortamında (`exportRuntimeBrowser.test.ts`) çalıştırılarak doğrulandı.

## 5. Bilinen Sınırlamalar
- Bağımsız HTML dışa aktarımında `Çıkış` düğmesi tarayıcı sekmesini kapatmaya veya `window.close()`/`window.alert()` çağırmaya çalışmaz; güvenli bildirim gösterir.
- `px` birimi kullanan öğeler farklı en-boy oranlarında yüzdeye dönüştürülerek ölçeklenir; mutlak kenar sabitlemesi gereken öğelerde `top-left` / `bottom-right` çapalarıyla `percent` birimi önerilir.

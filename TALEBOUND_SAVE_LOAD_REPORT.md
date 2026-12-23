# TaleBound — Visual Novel Kayıt / Yükleme (Save/Load) Sistemi Raporu

## 1. Özet
Hem uygulama içi React oynatıcısında hem de dışa aktarılan bağımsız HTML/ZIP oyunlarında tam uyumlu çalışan, origin izolasyonlu, otomatik kayıt destekli ve JSON dışa/içe aktarımlı profesyonel bir Save/Load sistemi geliştirilmiştir.

## 2. Eklenen ve Güncellenen Dosyalar
- **`src/utils/vnPlayerEngine.ts` (Güncellendi)**:
  - Sabitler: `VN_AUTO_SAVE_SLOT = 0`, `VN_SAVE_SLOTS = 6`, `VN_SAVE_FORMAT_VERSION = 1`, `VN_MAX_SAVE_FILE_BYTES = 512 * 1024`, `VN_GAME_VERSION_DEFAULT = '1.0.0'`.
  - Genişletilmiş `VnSaveSlotData` ve `VnSaveFileEnvelope` şemaları (`saveName`, `characterSummary`, `dialogueCompleted`, `autoSave`, `gameId`, `gameName`, `gameVersion`, `savedAt`, `save`).
  - `buildSaveFileName()` (Türkçe/Azerbaycanca karakterleri güvenli ASCII dosya adına dönüştürür: `gece-vardiyasi-save-002.json`, `gece-vardiyasi-save-auto.json`).
  - `buildSaveFileEnvelope()`, `validateAndParseSaveFile()` ve `getLatestSaveSlot()`.
  - `parseVnSaveSlots()` slot `0` (otomatik kayıt) ile slot `1..6` (manuel kayıtlar) ayrımını destekleyecek şekilde güncellendi.
- **`src/utils/vnSaveStorage.ts` (Yeni)**: `talebound_vn_saves_db_<gameKey>` ön ekli IndexedDB yedekleme/okuma katmanı (`localStorage` ile paralel çalışır; IndexedDB kullanılamıyorsa sessizce `localStorage` ile devam eder).
- **`src/components/player/PlayerVnModals.tsx` (Güncellendi)**:
  - `gallery` modalı eklendi.
  - Otomatik kayıt kartı (slot `0`) manuel slotlardan (`1..6`) görsel olarak ayrıldı.
  - İsteğe bağlı kayıt adı giriş alanı, JSON İçe Aktar (`<input type="file" accept=".json,application/json">`), kayıt başına JSON Dışa Aktar ve Sil düğmeleri eklendi.
  - Dolu manuel slota yazmadan önce `window.confirm` **olmadan** satır içi üzerine yazma onayı (`role="alertdialog"`) eklendi.
  - Tarayıcı depolamasının temizlenebileceğini belirten uyarı metni ve import hata bildirimi (`role="alert"`) eklendi.
- **`src/components/player/PlayerMainMenu.tsx` & `src/components/GamePlayerModal.tsx` (Güncellendi)**:
  - `Oyna`, `Devam Et` (kayıt yokken devre dışı), `Yeni Oyun` (kayıtları silmeden sıfırdan başlatır), `Yükle`, `Galeri`, `Ayarlar`, `Hakkında`, `Çıkış` düğmeleri desteklendi.
  - Sahne geçişlerinde ve seçim sonrası `autoSaveEnabled !== false` ise otomatik kayıt yalnızca slot `0`'a yazılır.
  - Yükleme sırasında `dialogueCompleted`, `variables`, `history`, `dialogueLog` ve aktif ses parçası geri yüklenir.
- **`src/utils/export/*` (Güncellendi)**:
  - `htmlBuilder.ts`: `gameId`, `gameVersion` ve güvenli `galleryAssets` referansları (medya blob'ları kopyalanmadan) JSON payload'a eklendi.
  - `runtimeMediaAndRouting.ts` & `runtimeRenderer.ts`: `tbAutoSave()`, `tbSaveToSlot()`, `tbLoadFromSlot()`, `tbContinueGame()`, `tbExportSaveSlot()`, `tbValidateAndParseSaveFile()`, `tbImportSaveText()`, `gallery` modalı ve satır içi üzerine yazma onay çubuğu React oynatıcıyla birebir aynı JSON şemasıyla (`autoSave`, `save`, sayısal `savedAt`) eklendi.
- **`src/utils/vnPlayerEngine.node.ts`, `vnPlayerEngine.test.ts`, `GamePlayerModal.test.tsx`, `exportRuntimeBrowser.test.ts` (Güncellendi)**: Kapsamlı kayıt/yükleme, doğrulama, üzerine yazma ve izolasyon testleri eklendi.

## 3. JSON Kayıt Şeması ve Güvenlik Doğrulaması
```json
{
  "format": "talebound-vn-save",
  "formatVersion": 1,
  "gameId": "<projectId>",
  "gameName": "<gameTitle>",
  "gameVersion": "1.0.0",
  "savedAt": 1735000000000,
  "save": {
    "slot": 1,
    "autoSave": false,
    "saveName": "Köprü Önü",
    "sceneId": "scene_2",
    "sceneIndex": 1,
    "activeAudioId": null,
    "dialogueCompleted": true,
    "characterSummary": "Ela",
    "history": [],
    "dialogueLog": [],
    "variables": {},
    "speaker": "Ela",
    "excerpt": "...",
    "savedAt": 1735000000000
  }
}
```
İçe aktarma doğrulaması:
- Boyut sınırı: `512 KB`
- Geçerli JSON sözdizimi kontrolü
- Yasaklı anahtar reddi: `__proto__`, `constructor`, `prototype`
- `format === 'talebound-vn-save'` ve `formatVersion === 1` kontrolü
- `gameId` eşleşme kontrolü (farklı oyuna ait kayıtlar reddedilir)
- `sceneId` referans kontrolü (olmayan sahne reddedilir)
- `variables` düz nesne doğrulaması ve değer sanitizasyonu

## 4. Depolama ve Origin İzolasyonu
- `localStorage`: `talebound_vn_saves_<gameKey>`, `talebound_vn_read_<gameKey>`, `talebound_vn_prefs_<gameKey>`
- `IndexedDB`: `talebound_vn_saves_db_<gameKey>`
- Tüm anahtarlar `/TaleBound/` alt dizininde aynı GitHub Pages origin'ini paylaşan diğer uygulamalarla çakışmayacak şekilde ön eklenir.
- Kayıt dosyaları medya (görsel/ses) verilerini tekrar kopyalamaz; yalnızca asset kimliklerini referans alır.

## 5. Doğrulama Sonuçları
- **`node:test`**: `src/utils/vnPlayerEngine.node.ts` — **5/5 test geçti**.
- **Vitest**: Tüm **26 test dosyası (192 test)** geçti (`azLocalization.test.tsx`, `sevenLanguages.test.tsx`, `vnPlayerEngine.test.ts`, `GamePlayerModal.test.tsx`, `exportRuntimeBrowser.test.ts` dahil).
- **TypeScript & Build**: `tsc --noEmit` ve `compile_applet` hatasız geçti.
- **Gerçek Tarayıcı (Headless Chromium)**: Masaüstü (`1440×900`) oynatıcı ana menüsünde `Continue` düğmesinin kayıt yokken devre dışı olduğu ve Save/Load modalında depolama uyarısı, `Import JSON` düğmesi ve `Slot 1..6` kartlarının düzgün görüntülendiği doğrulandı (0 konsol hatası/uyarısı).
- **Kapsam Notu**: Bağımsız HTML dışa aktarım çalışma zamanı, `exportRuntimeBrowser.test.ts` üzerinden JSDOM'da uçtan uca test edildi (Chromium'da doğrudan tek dosya açarak manuel test yapılmadı).

## 6. Bilinen Sınırlamalar
- Tarayıcı önbelleği/site verisi temizlendiğinde yerel `localStorage` ve IndexedDB kayıtları silinir; kullanıcıya arayüzde JSON yedekleme uyarısı gösterilir.
- Çok büyük ses/görsel medya kütüphaneleri için galeri önizlemesi dışa aktarımda asset kimliği üzerinden çalışır (`#1`, `#2` vb.), çünkü `TaleboundProject` tipinde ham dosya adları yer almaz.

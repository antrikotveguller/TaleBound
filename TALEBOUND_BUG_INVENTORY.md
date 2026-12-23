# TaleBound — Hata Envanteri (VN Motoru, Ana Menü Editörü, Save/Load, PWA & Export)

**Denetim Tarihi:** 23 Aralık 2026  
**Kapsam:** %100 Salt-Okunur Teknik Denetim — Bölüm 3 (VN Oynatma Motoru ve Runtime Eşitliği), Bölüm 4 (Ana Menü Koordinat Editörü), Bölüm 5 (Save/Load Sistemi), Bölüm 6 (PWA & HTML/ZIP Dışa Aktarma Motorları)  
**Kod Değişikliği:** 0

---

## Özet Hata Matrisi

| ID | Alan | Başlık | Önem |
|---|---|---|---|
| `BUG-01` | Save/Load | Tüm Studio projelerinin `gameId: 'active-project'` üretmesi nedeniyle farklı oyunlar arası save çakışması | `HIGH` |
| `BUG-02` | Export / Save | Export runtime'ın IndexedDB yedeğini yalnızca yazıp hiç okumaması (localStorage temizlenince kayıtlar dönmüyor) | `HIGH` |
| `BUG-03` | Save/Load Parity | Studio ile Export arasında JSON Save Import davranışının tamamen zıt olması ve dolu slotta onaysız sessiz üzerine yazma | `HIGH` |
| `BUG-04` | PWA Config | Adım 5 `PwaExportCard` ayarlarının (`displayMode`, `cacheVersion`, `maxCacheMb`, `offlineStrictFonts` vb.) projeye kaydedilmemesi ve sekme değiştirince sıfırlanması | `HIGH` |
| `BUG-05` | VN Motoru | `GamePlayerModal.handlePrevScene` geri alma akışında seçilen dalın `choiceTaken` etiketini tarihte bırakması ve `sceneHistory` boşken değişken/log geri alınamaması | `MEDIUM` |
| `BUG-06` | Ana Menü Editörü | Koordinat editöründe `device` (`tablet`/`mobile`) seçiminin `px` birimindeki kalıcı koordinatları bozması | `MEDIUM` |
| `BUG-07` | Ana Menü Editörü | Özel düzen (`menuLayout`) aktifken `'save'` eyleminin eksik kalması, `Continue` butonunun düşük kontrastlı/etiketsiz kalması ve çevirilerin baskılanması | `MEDIUM` |
| `BUG-08` | Ana Menü Editörü | Önizleme font/arkaplan saydamlık/kenarlık stilinin `PlayerMainMenu` ve Export runtime ile görsel uyumsuzluğu ve asimetrik `minW` hesabı | `MEDIUM` |
| `BUG-09` | Save/Load | Export `tbLoadSaveSlots` fonksiyonunun `localStorage` verisini doğrudan güvenip nested `history`/`dialogueLog` alanlarını sanitize etmemesi | `MEDIUM` |
| `BUG-10` | PWA / Export | `buildPwaPackage` / `PwaExportCard` içinde özel `splashImage` ikonlarının Service Worker `INITIAL_IMAGES` listesine veya HTML splash etiketine bağlanmaması | `MEDIUM` |
| `BUG-11` | Ana Menü Editörü | Varsayılan `Game Title` / `Subtitle` yer tutucularının Editör'de görünüp gerçek `PlayerMainMenu` açılışında boş olduğu için tamamen kaybolması | `LOW` |
| `BUG-12` | Export / UI | `GamePlayerModal` ve Export `Audio` senkronizasyonunda JSDOM/sessiz mod kenar durumları ve `tbExportSaveSlot` dosya indirme temizliği | `LOW` |

---

## Bölüm 3 — Visual Novel Oynatma Motoru ve Runtime Eşitliği

### BUG-05: `handlePrevScene` geri dönüşünde seçilen kararın `choiceTaken` etiketini geçmişte bırakması ve `history` boşken değişken geri alımının yapılmaması
- **Sorunun açıklaması:** `GamePlayerModal.tsx` içinde bir seçim yapıldığında `handleNextScene` (`satır 641-653`) önce bir önceki log girdisinin üzerine `choiceTaken: resolvedChoiceLabel` yazar ve **ardından** `dialogueLogLength: updatedLog.length` olarak anlık görüntüyü alır. Kullanıcı `Back` ile geri döndüğünde (`satır 775`), `dialogueLog.slice(0, prevEntry.dialogueLogLength)` işlemi bu log girdisini **hâlâ `choiceTaken` etiketiyle birlikte** korur — yani oyuncu geri dönüp başka bir karar verse veya henüz karar vermemiş olsa bile geçmiş ekranında geri alınan karar seçili görünür. Ayrıca `sceneHistory` boşken çalışan `else if (sceneIndex > 0)` fallback dalı (`satır 778-783`) değişkenleri (`variables`) ve diyalog günlüğünü (`dialogueLog`) geri almaz; buna karşılık `runtimeMediaAndRouting.ts` tarafı `state.history` üzerinden tamamen farklı mutasyon akışı yürütür.
- **Etkilenen dosya ve satırlar:** `src/components/GamePlayerModal.tsx:641-653, 770-784`; karşılaştırma için `src/utils/export/runtime/runtimeMediaAndRouting.ts`
- **İlgili fonksiyon / bileşen:** `handleNextScene`, `handlePrevScene` (`GamePlayerModal.tsx`)
- **Yeniden üretme adımları:**
  1. En az 2 seçenekli bir sahneden Seçenek A'yı tıklayın (Seçenek A bir değişkeni değiştirsin ve Scene 2'ye geçsin).
  2. Scene 2'de **History**'yi kontrol edin (Scene 1'de `→ Seçenek A` yazar), ardından **Back** tuşuna basın.
  3. Scene 1'e dönüldüğünde **History**'yi tekrar açın: geri alınmış Seçenek A hâlâ seçili etiket olarak görünür.
- **Kullanıcıya etkisi:** Oyuncu geri sarma yaptığında geçmiş günlüğü gerçeği yansıtmaz; `sceneHistory` dışı lineer geri almada ise hikâye değişkenleri kirli kalır.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** `VnHistorySnapshot` içine `dialogueLogLength`'i `choiceTaken` eklenmeden *önceki* uzunluk veya son girdinin temiz kopyasını alacak şekilde kaydedin; geri alımda son log girdisinden `choiceTaken` alanını temizleyin ve `else if (sceneIndex > 0)` fallback'inde en son log girdisini kırpın.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı; canlı browser testinde diyalog sayacının (`1 / 6`) kaldırıldığı (`hasDialogueCounterSlash: false`) ve hayalet `1` seçiminin çıkmadığı da doğrulandı.

---

## Bölüm 4 — Ana Menü Koordinat ve Yerleşim Editörü

### BUG-06: Koordinat Editörü'nde önizleme cihazını (`Tablet` / `Mobile`) değiştirmek `px` modundaki kalıcı proje koordinatlarını bozuyor
- **Sorunun açıklaması:** `MainMenuLayoutEditor.tsx` içinde `stageDims` seçili önizleme cihazına (`desktop` = proje çözünürlüğü, `tablet` = `1024×768`, `mobile` = `393×852`) göre değişir (`satır 142-146`). Ancak öğe sürükleme (`satır 366-380`), `px` → `percent` dönüşümü ve hizalama (`handleAlign`, `satır 395-404`) doğrudan bu geçici `stageDims` üzerinden hesaplanıp kalıcı `mainMenu.menuLayout.elements` içine yazılır.
- **Etkilenen dosya ve satırlar:** `src/components/steps/MainMenuLayoutEditor.tsx:142-146, 254-277, 361-383, 395-404`
- **İlgili fonksiyon / bileşen:** `MainMenuLayoutEditor` (`stageDims`, `handlePointerMoveStage`, `handleAlign`, `updateElement`)
- **Yeniden üretme adımları:**
  1. Koordinat Editörü'nde üst çubuktan **Mobile** önizlemeyi seçin (`393×852`).
  2. Herhangi bir butonu sürükleyin veya **Align Center** tıklayın, sonra **Desktop**'a (`1280×720`) dönün veya oyunu başlatın.
  3. Öğe konumlarının ve boyut yüzdelerinin masaüstü tuvalinde kaydığını/bozulduğunu görün.
- **Kullanıcıya etkisi:** Kullanıcı mobil önizlemede kontrol etmek isterken yanlışlıkla masaüstü ana oyun yerleşimini bozar.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** `device` önizlemesini yalnızca görsel test çerçevesi yapın (salt-okunur önizleme) ya da tüm koordinat yazımlarını daima `resSpec.width × resSpec.height` tabanına normalize edin; cihaz bazlı ayrı yerleşim planlanıyorsa `mobileOverrides` saklayın.
- **Test edilip edilmediği:** Kod incelemesi ve `playwright-cli` Koordinat Editörü denetimiyle doğrulandı.

### BUG-07: Özel düzen (`menuLayout`) modunda `'save'` eylemi eksik, `Continue` kontrastı/çevirisi eksik ve `el.label` çoklu dili eziyor
- **Sorunun açıklaması:**
  1. `menuLayout.ts:27-39` (`isValidMenuElementKind`) `'save'` türünü geçerli kabul eder, ancak `BUILT_IN_MENU_ELEMENT_IDS`, `ACTION_OPTIONS` (`MainMenuLayoutEditor.tsx:86-96`), `PlayerMainMenu.tsx:97-125` (`triggerAction`) ve `runtimeRenderer.ts:191-229` (`tbTriggerMenuAction`) içinde `'save'` eylemi hiç desteklenmez — dolayısıyla kullanıcı `'save'` türünde öğe ekleyemez/bağlayamaz.
  2. `PlayerMainMenu.tsx:128` ve `runtimeRenderer.ts:217` üzerinde `el.label` boş değilse doğrudan onu döndürür; bu da `resolvedMenu` üzerinden yapılacak çoklu dil çevirilerini tamamen devre dışı bırakır. Üstelik `MenuTranslation` tipi (`project.ts:174-188`) `continue`, `new-game`, `load`, `gallery`, `exit` butonları için hiç çeviri alanı içermez.
  3. Canlı tarayıcı testinde (`audit-player-menu.png`) `Continue` butonu devre dışıyken (`disabled:opacity-45`) koyu arka plan üzerinde koyu gri yazı nedeniyle çok düşük okunabilirlik gösterir.
- **Etkilenen dosya ve satırlar:** `src/utils/menuLayout.ts:27-39, 79`; `src/components/steps/MainMenuLayoutEditor.tsx:86-96, 193`; `src/components/player/PlayerMainMenu.tsx:97-153, 273`; `src/utils/export/runtime/runtimeRenderer.ts:191-229`; `src/types/project.ts:174-188`
- **İlgili fonksiyon / bileşen:** `triggerAction`, `getElementLabel`, `tbTriggerMenuAction`
- **Yeniden üretme adımları:**
  1. Çoklu dil aktif bir projede Koordinat Editörü'nde `Start Game` öğesinin etiketini düzenleyin ve oyuncu içinde dili değiştirin — özel yerleşimli öğe dili değişmez.
  2. `ACTION_OPTIONS` listesinde oyun içi Kaydet (`save`) eylemini arayın — yoktur.
- **Kullanıcıya etkisi:** Özel yerleşimde buton isimleri çevrilemez; bazı menü butonları (Devam Et, Yükle, Galeri, Çıkış) ikincil oyun dillerinde her zaman tek dilde kalır.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** `MenuTranslation` içine tüm dahili menü butonlarını ekleyin; `MenuElementLayout` için isteğe bağlı `labelTranslations` desteği açın veya `el.label` yalnızca `kind === 'custom'` için çeviri üstü sayılsın; `ACTION_OPTIONS` ve runtime içine eksik eylem desteğini/temiz dokümantasyonu ekleyin.
- **Test edilip edilmediği:** Kaynak kod + canlı tarayıcı ekran görüntüsü (`audit-player-menu.png`) ile doğrulandı.

### BUG-08: Koordinat Editörü önizlemesi ile gerçek oyuncu / Export runtime arasında görsel uyumsuzluk ve asimetrik `minW` hesabı
- **Sorunun açıklaması:**
  1. `MainMenuLayoutEditor.tsx:885-927` içinde önizleme kutuları sabit `16px`/`22px`/`11px`/`12px` yazı tipi ve opak `theme.dialogueBgColor` rengi (`theme.dialogueOpacity` uygulanmadan) kullanırken, `PlayerMainMenu.tsx:235, 253, 284` ve `runtimeRenderer.ts` ölçeklenmiş `metrics.menuTitlePx`, `17 * unit`, `metrics.menuBtnFontPx` ve `getMenuButtonStyle` kenarlık/hover/opaklık ayarlarını uygular.
  2. `menuLayout.ts:360-395` (`resolveMenuElementRectPx`) `widthPct >= 20` için `minW = 120` alt sınırı uygularken, ters dönüşüm yapan `convertRectPxToCoords` (`menuLayout.ts:431-434`) daima `72` alt sınırı kullanır; bu asimetri dar tuvallerde sürükleme sırasında küçük koordinat kayması oluşturur.
- **Etkilenen dosya ve satırlar:** `src/components/steps/MainMenuLayoutEditor.tsx:885-927`; `src/utils/menuLayout.ts:360-395, 431-434`
- **İlgili fonksiyon / bileşen:** `resolveMenuElementRectPx`, `convertRectPxToCoords`, `MainMenuLayoutEditor` stage preview
- **Yeniden üretme adımları:** `audit-menu-editor.png` (Editör) ile `audit-player-menu.png` (Gerçek Oyuncu) ekran görüntülerini karşılaştırın.
- **Kullanıcıya etkisi:** Editörde turuncu dolgulu ve tam sığan görünen öğeler, gerçek oyunda farklı kenarlık/dolgu ve daha küçük/büyük fontla taşabilir.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Editör tuvali içinde de `getMenuButtonStyle`, `getStageTypographyMetrics` ve `hexToRgba(theme.dialogueBgColor, theme.dialogueOpacity)` kullanın; `resolveMenuElementRectPx` ve `convertRectPxToCoords` alt sınırlarını tek fonksiyonda eşitleyin.
- **Test edilip edilmediği:** Evet — `audit-menu-editor.png` vs `audit-player-menu.png` görsel karşılaştırması ve kaynak kodla doğrulandı.

### BUG-11: Koordinat Editörü'nde varsayılan `"Game Title"` / `"Subtitle"` kutuları gösterilirken gerçek oyunda başlık boşsa tamamen gizleniyor
- **Sorunun açıklaması:** `MainMenuLayoutEditor.tsx` boş `gameTitle` / `gameSubtitle` durumunda bile tuvalde `"Game Title"` / `"Subtitle"` yer tutucu kutularını sürüklenebilir olarak gösterir, fakat `PlayerMainMenu.tsx:227-259` boşsa DOM'dan tamamen kaldırır.
- **Etkilenen dosya ve satırlar:** `src/components/steps/MainMenuLayoutEditor.tsx:194-198`, `src/components/player/PlayerMainMenu.tsx:227-259`
- **İlgili fonksiyon / bileşen:** `PlayerMainMenu`, `MainMenuLayoutEditor`
- **Yeniden üretme adımları:** Yeni boş proje açıp Koordinat Editörü'ne girin (`Game Title` görünür), ardından Preview Game açın (başlık görünmez).
- **Kullanıcıya etkisi:** Kullanıcı editörde hizaladığı başlık yer tutucusunun neden oyunda çıkmadığını anlamakta zorlanabilir.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** Başlık/alt başlık metni boş olduğunda editörde soluk `"Boş (Oyunda gizli)"` etiketi veya uyarı rozeti gösterin.
- **Test edilip edilmediği:** Evet — `audit-menu-editor.png` ve `audit-player-menu.png` canlı görüntüleriyle doğrulandı.

---

## Bölüm 5 — Save/Load Sistemi Bulguları

### BUG-01: Tüm Studio projelerinin `projectId: 'active-project'` taşıması farklı oyunlar arası JSON save çakışmasına yol açıyor
- **Sorunun açıklaması:** `projectValidation.ts:891` tüm aktif Studio projelerinin kimliğini sabit `'active-project'` (`ACTIVE_PROJECT_ID`) olarak zorlar. Hem `GamePlayerModal.tsx:704, 830, 932, 960` hem `htmlBuilder.ts:221` kayıt `gameId` değerini `project.projectId || safeGameKey` olarak aldığı için **TaleBound ile oluşturulan ve dışa aktarılan HER oyunun** JSON kayıt dosyası içinde `"gameId": "active-project"` yazar. İlk sahne ID'leri aynı olan (örneğin varsayılan şablon ID'li) tamamen alakasız iki farklı HTML/PWA oyununun save dosyaları birbirine "doğru oyun" olarak kabul edilip yüklenir!
- **Etkilenen dosya ve satırlar:** `src/utils/projectValidation.ts:891`, `src/components/GamePlayerModal.tsx:704, 830, 932, 960`, `src/utils/export/htmlBuilder.ts:221`
- **İlgili fonksiyon / bileşen:** `normalizeProjectData`, `buildSaveFileEnvelope`, `validateAndParseSaveFile`
- **Yeniden üretme adımları:**
  1. Varsayılan sahne ID'siyle Oyun A'yı HTML/PWA olarak dışa aktarın ve JSON Save indirin (`gameId: "active-project"` içerir).
  2. Tamamen farklı içerikle (ama aynı ilk sahne ID'sine sahip) Oyun B'yi dışa aktarın.
  3. Oyun A'nın save JSON'unu Oyun B içine import edin — `"wrong-game"` hatası tetiklenmez.
- **Kullanıcıya etkisi:** Farklı oyunların save dosyaları yanlış oyuna yüklenerek sahne sırası, hikâye değişkenleri ve diyalog geçmişi bozulabilir.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** Save dosyası `gameId` alanı olarak `'active-project'` yerine her projeye özgü kalıcı UUID veya `safeGameKey` (`buildVnGameKey(title, firstSceneId)`) kullanın; `'active-project'` değerini asla export `gameId` olarak yaymayın.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

### BUG-02: Dışa aktarılan HTML/ZIP/PWA runtime `tbMirrorSavesToIdb` ile IndexedDB'ye yazıyor ama `tbLoadSaveSlots` hiç IndexedDB okumuyor
- **Sorunun açıklaması:** `runtimeMediaAndRouting.ts:182-204` (`tbMirrorSavesToIdb`) dışa aktarılan oyunda her kaydetmede kayıtları `VN_SAVE_DB_NAME` IndexedDB veritabanına yedekliyor. Ancak `tbLoadSaveSlots` (`satır 206-220`) yalnızca `window.localStorage.getItem(VN_SAVE_KEY)` okur — IndexedDB'den geri yükleme kodu exported runtime'da **hiç yoktur** (yalnızca Studio `GamePlayerModal.tsx:216` içindeki `readSavesFromIndexedDb` IDB okur).
- **Etkilenen dosya ve satırlar:** `src/utils/export/runtime/runtimeMediaAndRouting.ts:182-220`; karşılaştırma `src/components/GamePlayerModal.tsx:215-224`
- **İlgili fonksiyon / bileşen:** `tbMirrorSavesToIdb`, `tbLoadSaveSlots`
- **Yeniden üretme adımları:**
  1. Dışa aktarılan HTML/PWA oyununda Slot 1'e kayıt alın (`localStorage` + IndexedDB'ye yazılır).
  2. Tarayıcıdan yalnızca `localStorage` anahtarını temizleyin (veya `localStorage` kotası dolsun), IndexedDB kalsın ve sayfayı yenileyin.
  3. Oyunda tüm slotlar boş görünür, IndexedDB yedeği okunmaz.
- **Kullanıcıya etkisi:** Export edilmiş oyunda IndexedDB yedeklemesi tek yönlü ölü koddur; PWA / tarayıcıda `localStorage` sıfırlandığında oyuncu kayıtlarına otomatik dönemez.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** Export runtime başlangıcında `localStorage` boşsa `VN_SAVE_DB_NAME` veritabanından asenkron olarak okuyup `state` ve `localStorage`'a geri doldurun ve yeniden render tetikleyin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

### BUG-03: Studio ve Export Runtime arasında JSON Save Import akışı birbirine zıt ve Export tarafı dolu slotu onaysız eziyor
- **Sorunun açıklaması:**
  - **Studio (`GamePlayerModal.tsx:973`):** İçe aktarılan JSON save dosyasını doğrudan bellekte aktif oyuna yükler (`applyLoadedSlotData`) ancak `saveSlots`, `localStorage` veya IndexedDB'ye **kaydetmez**. Oyuncu pencereyi kapatırsa içe aktarılan kayıt kaybolur.
  - **Export (`runtimeMediaAndRouting.ts:795-828`, `tbImportSaveText`):** İçe aktarılan JSON save dosyasını doğrudan oyuna **yüklemez**, bunun yerine 1–6 arası boş ilk slota yazar; ancak **1–6 arası tüm slotlar doluysa `targetSlot`'un üzerine hiçbir onay istemeden doğrudan yazar**.
- **Etkilenen dosya ve satırlar:** `src/components/GamePlayerModal.tsx:949-977`, `src/utils/export/runtime/runtimeMediaAndRouting.ts:795-828`
- **İlgili fonksiyon / bileşen:** `handleImportSaveFile` (`GamePlayerModal`), `tbImportSaveText` (`runtimeMediaAndRouting`)
- **Yeniden üretme adımları:**
  1. Studio önizlemede bir `.json` save import edin: oyun hemen açılır ama **Save/Load** modalını açınca slota kaydedilmediğini görün.
  2. Export HTML'de 6 slotu doldurun ve 7. bir `.json` save import edin: onay iletişim kutusu açılmadan mevcut slotlardan birinin silinip ezildiğini görün.
- **Kullanıcıya etkisi:** Studio ve dışa aktarılan oyun arasında tutarsız kullanıcı deneyimi ve dolu slotun onay alınmadan kalıcı olarak üzerine yazılmasıyla veri kaybı.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** Her iki tarafta davranış standardı belirleyin: boş slota yaz veya tüm slotlar doluysa mevcut overwrite onay modalını (`pendingOverwriteSlot` + içe aktarılan bekleyen dosya) açın; isteğe bağlı olarak doğrudan yükleyin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

### BUG-09: Export runtime `tbLoadSaveSlots` fonksiyonu `localStorage` verisindeki nested `history` ve `dialogueLog` öğelerini sanitize etmiyor
- **Sorunun açıklaması:** Studio (`vnPlayerEngine.ts:353-425`, `parseVnSaveSlots`) tüm alanları uzunluk ve tür sınırlarıyla temizlerken, export runtime içindeki `tbLoadSaveSlots` (`runtimeMediaAndRouting.ts:206-220`) yalnızca `JSON.parse` sonrası `sceneIndex` sayı kontrolü yapıp slot nesnesini olduğu gibi alır; bozuk/el ile değiştirilmiş veya eski `localStorage` kaydındaki hatalı `history`, `dialogueLog` veya `variables` alanlarını filtrelemez.
- **Etkilenen dosya ve satırlar:** `src/utils/export/runtime/runtimeMediaAndRouting.ts:206-220` vs `src/utils/vnPlayerEngine.ts:353-425`
- **İlgili fonksiyon / bileşen:** `tbLoadSaveSlots`
- **Yeniden üretme adımları:** Export oyununun `localStorage` JSON'unda `history: null` veya bozuk `dialogueLog: [null]` bırakarak oyunu ve History modalını açın.
- **Kullanıcıya etkisi:** Kısmen bozulmuş `localStorage` kaydı History veya Back akışında runtime hatasına yol açabilir.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** Export runtime içinde de `history`, `dialogueLog` ve `variables` için `tbSanitizeVariables` / dizi eleman doğrulaması ekleyin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

---

## Bölüm 6 — PWA ve Export Motoru Bulguları

### BUG-04: Adım 5 `PwaExportCard` ayarları proje verisine kalıcı olarak kaydedilmiyor
- **Sorunun açıklaması:** `StepPreviewAndExport.tsx:67-69` içinde `pwaConfig` yalnızca bileşen içi `useState` olarak tutulur ve `TaleboundProject` (`src/types/project.ts:487-514`) içinde `pwaConfig` alanı tanımlı değildir. Kullanıcı Adım 5'te profili (`offline-ready`), görüntüleme modunu (`fullscreen`), yönlendirmeyi (`landscape`), önbellek boyutunu (`80 MB`) veya `offlineStrictFonts` ayarını değiştirdikten sonra Adım 3 veya 4'e gidip geri döndüğünde ya da sayfayı yenilediğinde tüm PWA ayarları sıfırlanır.
- **Etkilenen dosya ve satırlar:** `src/components/steps/StepPreviewAndExport.tsx:67-69, 615-629`; `src/types/project.ts:487-514`
- **İlgili fonksiyon / bileşen:** `StepPreviewAndExport` (`pwaConfig`), `PwaExportCard`
- **Yeniden üretme adımları:**
  1. Adım 5 → PWA Export kartında profili **Offline Ready** (`80 MB`) yapın ve `cacheVersion` değerini özelleştirin.
  2. Üst wizard'dan **4. Özet ve Durum**'a geçin, ardından **5. Önizleme ve Dışa Aktarma**'ya geri dönün.
  3. PWA ayarlarının varsayılan `standalone` (`40 MB`) değerine sıfırlandığını görün.
- **Kullanıcıya etkisi:** Her PWA dışa aktarımında ayarların baştan yapılması gerekir ve `.talebound.zip` / IndexedDB yedeği PWA dışa aktarım profilini koruyamaz.
- **Önem seviyesi:** `HIGH`
- **Önerilen düzeltme:** `TaleboundProject` arayüzüne opsiyonel `pwaConfig?: PwaExportConfig` alanı, `projectValidation.ts` içine doğrulama ve `useProjectPersistence` üzerinden otomatik kayıt ekleyin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

### BUG-10: Özel yüklenen `splashImage` ikonu `PwaExportCard` tarafından paketlense bile HTML/SW önbellek akışında kullanılmıyor
- **Sorunun açıklaması:** `PwaExportCard.tsx:150-159` kullanıcının yüklediği `splashImage` dosyasını ZIP içinde `assets/icons/splash-screen.png` olarak ekler, ancak `buildPwaManifest` (`pwaBuilder.ts:250`) bunu bilinçli atlar, `htmlBuilder.ts:280-314` içine `<link rel="apple-touch-startup-image">` eklemez ve `PwaExportCard` / `exportPwaGamePackage` içinde Service Worker `INITIAL_IMAGES` listesine eklenmezse ölü dosya olarak kalır (`imageFiles` kontrol edilmeli — manifest ve pre-cache ikon dosyaları dışındakiler runtime'da gösterilmez).
- **Etkilenen dosya ve satırlar:** `src/components/export/PwaExportCard.tsx:150-159`; `src/utils/export/pwaBuilder.ts:250`; `src/utils/export/htmlBuilder.ts:280-314`
- **İlgili fonksiyon / bileşen:** `PwaExportCard`, `buildPwaManifest`, `buildStandaloneGameHtml`
- **Yeniden üretme adımları:** `AppIdentityEditorModal` içinde `Splash Screen Image` yükleyip PWA paketi dışa aktarın; ZIP içindeki `index.html` ve `manifest.webmanifest` dosyalarında `splash-screen.png` referansı arayın (0 eşleşme).
- **Kullanıcıya etkisi:** Kullanıcı özel açılış görseli yüklese bile PWA kurulumunda iOS `apple-touch-startup-image` veya özel splash ekranında gösterilmez.
- **Önem seviyesi:** `MEDIUM`
- **Önerilen düzeltme:** `htmlBuilder.ts` PWA meta bölümüne `splashImage` için `<link rel="apple-touch-startup-image" href="./assets/icons/splash-screen.png" />` (veya opsiyonel başlangıç ekranı) bağlayın ya da `PwaExportCard` önizlemesinde yalnızca referans görseli olduğunu açıkça belirtin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

### BUG-12: `runtimeRenderer.ts` ve `GamePlayerModal` ses / indirme küçük uyumsuzlukları
- **Sorunun açıklaması:**
  1. `GamePlayerModal.tsx:944` ve `runtimeMediaAndRouting.ts` indirme `URL.revokeObjectURL` çağrısını farklı zamanlayıcı/akışlarla yapar; mobil Safari'de çok hızlı revoke (veya `a.click()` sonrası DOM'dan anında `remove()`) bazı durumlarda indirme başlatmadan URL'nin iptal edilmesine neden olabilir (şu an 1000ms olduğu için masaüstünde güvenlidir, ancak Export tarafındaki `tbExportSaveSlot` kontrol edilmelidir).
  2. Export `runtimeRenderer.ts:1730-1737` içinde ses kaydırıcısı değiştirildiğinde `tbSavePrefs()` çağrılmadığı için oyun yenilendiğinde ses düzeyi sıfırlanır (yalnızca text speed preset değiştirildiğinde `tbSavePrefs()` çağrılır!).
- **Etkilenen dosya ve satırlar:** `src/utils/export/runtime/runtimeRenderer.ts:1705-1740`; karşılaştırma `src/components/GamePlayerModal.tsx:1081-1107`
- **İlgili fonksiyon / bileşen:** Export `settings` modal `inVolRange.oninput` (`runtimeRenderer.ts:1730`)
- **Yeniden üretme adımları:** Export edilen HTML oyununda Ayarlar modalından sesi %20'ye çekip tarayıcıyı yenileyin; ses ayarı proje varsayılanına (%80) döner.
- **Kullanıcıya etkisi:** Export edilmiş oyunda ses seviyesi tercihi oturumlar arasında kalıcı olmaz.
- **Önem seviyesi:** `LOW`
- **Önerilen düzeltme:** `inVolRange.oninput` / `onchange` ve mute toggle içinde de `tbSavePrefs()` çağırın ve açılışta `volumePct`/`muted` tercihlerini `localStorage`'dan yükleyin.
- **Test edilip edilmediği:** Kaynak kod incelemesiyle doğrulandı.

---

## Yerel Ortamda Test Edilemeyen Alanlar

1. **Gerçek HTTPS Origin Üzerinden PWA Kurulumu (`beforeinstallprompt` & `display: standalone`):** `localhost:3000` dev ortamında Stüdyo PWA olarak çalışır ancak kullanıcı tarafından **dışa aktarılan PWA ZIP paketinin** gerçek bir HTTPS sunucuya yüklenip Android Chrome / Desktop Edge'de tek tıkla yüklenmesi bu ortamda çalıştırılmadı.
2. **iOS Safari "Add to Home Screen":** Apple cihaz ve WebKit fiziksel ortamı контейнерde bulunmadığından `apple-touch-icon` ve iOS `standalone` davranışı yalnızca üretilen HTML/meta etiketleri üzerinden doğrulandı.
3. **`file://` Protokolü Altında Tek HTML Save/Load Stresi:** Farklı işletim sistemlerinde `file://` origin kısıtları altında (özellikle `origin === 'null'`) tarayıcıların IndexedDB/localStorage davranışları gerçek masaüstü dosyası açılarak test edilmedi.

---

## Önceliklendirilmiş Düzeltme Yol Haritası

1. **HIGH:** `BUG-01` — `gameId` olarak `'active-project'` yerine her oyuna özgü kalıcı kimlik / `safeGameKey` kullanın.
2. **HIGH:** `BUG-02` & `BUG-03` — Export runtime'da `tbMirrorSavesToIdb` için çift yönlü IndexedDB kurtarma okuyucusu ekleyin; Studio & Export JSON Save Import akışlarını eşitleyin ve 6/6 dolu slotta zorunlu onay diyaloğu gösterin.
3. **HIGH:** `BUG-04` — `pwaConfig` ayarlarını `TaleboundProject` şemasına ekleyip kalıcı hale getirin.
4. **MEDIUM:** `BUG-05`, `BUG-06`, `BUG-07`, `BUG-08`, `BUG-09`, `BUG-10` — `handlePrevScene` `choiceTaken` geçmiş temizliğini düzeltin; `MainMenuLayoutEditor` cihaz önizlemesini kalıcı koordinatlardan yalıtın; `'save'` / çoklu dil / görsel önizleme eşitliğini sağlayın; Export `localStorage` parse sanitasyonunu güçlendirin ve `splashImage` entegrasyonunu tamamlayın.
5. **LOW:** `BUG-11`, `BUG-12` — Boş başlık yer tutucusu ipucunu ve Export ses ayarı kalıcılığını ekleyin.

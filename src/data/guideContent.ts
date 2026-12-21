import {resolveCoreUiFallback} from '../i18n/languageDetection';
import {CoreUiLanguageCode, UiLanguageCode, WizardStep} from '../types/project';

export type GuideSectionId = 'quickstart' | 'media-scenes' | 'dither-audio' | 'i18n-export';

export interface GuideCard {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
  exampleLabel: string;
  exampleText: string;
  targetStep?: WizardStep;
}

export interface GuideSection {
  id: GuideSectionId;
  number: string;
  shortTitle: string;
  title: string;
  intro: string;
  cards: GuideCard[];
}

export function getGuideSections(lang: UiLanguageCode): GuideSection[] {
  const clean = typeof lang === 'string' ? lang.trim().toLowerCase() : 'en';
  if (clean === 'az' || clean.startsWith('az-latn') || clean === 'az-az') {
    return GUIDE_CONTENT_BY_LANG.az;
  }
  const coreLang = resolveCoreUiFallback(lang);
  return GUIDE_CONTENT_BY_LANG[coreLang] ?? GUIDE_CONTENT_BY_LANG.en ?? GUIDE_CONTENT_BY_LANG.tr;
}

const GUIDE_CONTENT_BY_LANG: Record<CoreUiLanguageCode | 'az', GuideSection[]> = {
  tr: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'Hızlı Başlangıç & Ana Menü',
      title: 'Hızlı Başlangıç ve Ana Menü Tasarımı',
      intro:
        'Birkaç dakikada oyununuzun atmosferini seçin, başlık ekranını kurun ve sağdaki canlı önizlemeden anında test edin.',
      cards: [
        {
          id: 'genre-templates',
          title: 'Tür & Tema Şablonu Seçimi',
          summary:
            'Adım 1’de Korku, Komedi, Dram veya Bilim Kurgu şablonlarından birini seçerek renk paleti, yazı tipi ve diyalog kutusu karakterini tek tıkla başlatın.',
          bullets: [
            'Her tür; arka plan, çerçeve, metin ve vurgu rengi için uyumlu bir başlangıç paleti sunar.',
            'Kutu kenar stilini (piksel basamaklı, çift çerçeve, ince çizgi, yuvarlatılmış, düz) ve saydamlığı dilediğiniz gibi özelleştirin.',
            'Sağdaki Canlı Önizleme > Tema sekmesinde örnek diyalog ve seçimleri anında görün.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Psikolojik bir gizem oyunu için "Dram" şablonunu seçip kutu saydamlığını %88’e, yazı tipini serif karaktere çekerek sakin bir okuma ritmi kurabilirsiniz.',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'Başlık, Alt Başlık & Dikey Hiyerarşik Menü',
          summary:
            'Adım 2’de oyunun adını, alt başlığını, menü arka planını ve müziğini belirleyin. Ana menü butonları her zaman okunaklı bir dikey sütun halinde sıralanır.',
          bullets: [
            'Oyuna Başla (kayıtlı oyun varsa Devam Et), Ayarlar ve Credits butonları daima alt alta hiyerarşik durur.',
            'Buton grubunu sahne üzerinde Sol, Orta veya Sağ konumlara yaslayabilirsiniz.',
            'Ayarlar ve Credits alt ekranlarını açıp kapatabilir, Credits alanına yazar/müzik/teşekkür bilgilerinizi girebilirsiniz.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Arka plan görselinizin sağ tarafı kalabalıksa buton hizalamasını "Sol" seçerek başlık ve dikey buton sütununu boş alana yerleştirin.',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'Buton Kenar Stilleri, Kayıtlı Oyun & Canlı Önizleme',
          summary:
            'Menü butonlarının kenarlık stili, kalınlığı, köşe yarıçapı ve normal/üzerine gelince (hover) renklerini sahnenin ruhuna göre ayarlayın.',
          bullets: [
            'Piksel basamaklı, keskin çizgi, yuvarlatılmış veya kenarlıksız stiller arasında geçiş yapın.',
            'Oynatıcıda ve dışa aktarılan oyunlarda oyuncu ilerlemesi otomatik saklanır; ana menüden "Devam Et" ile kalınan sahneye dönülür.',
            'Sağdaki Canlı Önizleme > Ana Menü sekmesinden ses çalma, Ayarlar ve Credits ekranlarını editörden çıkmadan test edin.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Bilim Kurgu projesinde keskin çizgi kenarlık (1px), koyu yarı saydam arka plan ve parlak camgöbeği hover rengiyle temiz bir terminal menüsü elde edin.',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'Medya, Sürükle-Bırak & Sahneler',
      title: 'Medya & Dizinler, Sürükle-Bırak ve Düğüm / Child Sahne Editörü',
      intro:
        'Tüm görsel ve ses dosyalarınızı tekilleştirilmiş havuzda düzenleyin, sürükle-bırak ile sahnelere bağlayın ve dallanan sahne akışları kurun.',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'Medya & Dizinler Penceresi ve Tekil assetId Havuzu',
          summary:
            'Üst adım çubuğundaki "Medya & Dizinler" düğmesiyle sanal klasör yapısını açın; dosyalarınızı düzenlerken belleği koruyun.',
          bullets: [
            'Varsayılan backgrounds/, characters/, audio/, misc/ klasörlerine ek olarak kendi özel klasörlerinizi oluşturabilirsiniz.',
            'Dosyaları klasörler arasında taşıyabilir, türe veya ada göre filtreleyebilirsiniz.',
            'Aynı görsel veya ses dosyası birden fazla sahnede kullanılsa bile SHA-256 özetiyle tekil assetId altında yalnızca bir kez saklanır.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Bölüm 1 ve Bölüm 2 için "backgrounds/bolum-1" klasörü açıp ortak koridor görselini buraya taşıyın; her iki sahne aynı assetId’ye bağlanır ve yedek boyutu büyümez.',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'Sürükle-Bırak (Drag & Drop) ile Hızlı Atama',
          summary:
            'Medya penceresinden veya bilgisayarınızdaki klasörden dosya sürükleyerek sahne, karakter veya menü alanlarına doğrudan bırakın.',
          bullets: [
            'Bir görseli sağdaki Canlı Önizleme sahnesine bırakarak aktif sahnenin arka planını anında değiştirin.',
            'Karakter kartındaki sprite alanına görsel bırakarak karaktere görünüm atayın; piksel art ise "Pixel Art: Keskin Kenarlar" seçeneğini açın.',
            'Düğüm Grafiği görünümünde görselleri doğrudan ilgili sahne düğümünün üzerine sürükleyip arka plan atayabilirsiniz.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Medya & Dizinler penceresini açık tutup "characters/" klasöründeki Elena PNG dosyasını doğrudan sahnedeki Elena karakter kutusuna sürükleyin.',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'Düğüm Grafiği ve Alt Sahne (Child) Hiyerarşisi',
          summary:
            'Adım 3’te "Liste" görünümünden "Düğüm Grafiği"ne geçerek hikâye dallanmalarını görsel olarak kurgulayın.',
          bullets: [
            'Her sahneye "Seçenek / Dal Ekle" ile oyuncu kararları ekleyin ve hedef sahneyi seçin veya tek tıkla yeni bir Child sahne oluşturun.',
            'Seçenek olmayan sahnelerde "Sonraki Sahne" alanıyla doğrusal akışı koruyabilir ya da hikâyeyi sonlandırabilirsiniz.',
            '"Düğümleri Düzenle" butonu sahne ağacını otomatik olarak hizalar.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            '"İstasyon Kapısı" sahnesine "Kapıyı Çal" ve "Pencereden Bak" adlı iki seçenek ekleyin; her biri için "Yeni Child Sahne Oluştur"a basıp iki ayrı son hazırlayın.',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'Yüzde Bazlı A → B Hareketi & Filesystem Konum Yolları',
          summary:
            'Karakter giriş-çıkışlarını çözünürlükten bağımsız yüzde (X%, Y%) koordinatları ve hazır/özel konum yollarıyla tanımlayın.',
          bullets: [
            '"A Noktası Seç" ve "B Noktası Seç" butonlarıyla sahne üzerinde doğrudan tıklayın veya pinleri sürükleyin.',
            'Konum Yolları bölümünden yerleşik konumları (ör. sahne-sol, sahne-orta) ya da kendi oluşturduğunuz "konumlar/kapi-onu" gibi yolları seçin.',
            'Süreyi (ms), senkronizasyonu (sahneyle birlikte veya hareket bitince diyalog) ve yatay aynalamayı (Otomatik/Normal/Ters) ayarlayın.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Başlangıç konumunu "konumlar/dis-sol" (%-10, %58), bitiş konumunu "konumlar/merkez" (%50, %58) yapıp "Hareket bitince diyaloğu göster"i seçin.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'Dither, Ses & Daktilo',
      title: 'Dither & Retro Görsel Efekt Stüdyosu, Ses ve Daktilo',
      intro:
        'Orijinal görsellerinizi koruyarak atmosferik retro/piksel dokular uygulayın ve Web Audio tabanlı daktilo sesiyle sahne müziklerini dengeleyin.',
      cards: [
        {
          id: 'dither-lab',
          title: 'Dither & Retro Görsel Efekt Stüdyosu',
          summary:
            'Ana menü ve sahne editörü içindeki Dither Stüdyosu ile gerçek zamanlı renk azaltma, tram (dithering) ve CRT dokuları ekleyin.',
          bullets: [
            'Ordered Matrix (Bayer 2×2–16×16, Blue Noise) veya Error Diffusion (Floyd-Steinberg, Atkinson, Stucki, Sierra) algoritmalarından birini seçin.',
            'Game Boy, CGA, C64, NES, PICO-8, Mac 1-Bit, Sepia Noir gibi paletler ve tür önayarlarını deneyin.',
            '"Basılı Tut: Önce / Sonra" ve "Bölünmüş Karşılaştırma" araçlarıyla orijinal görselle anlık farkı inceleyin.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Korku sahnesinde "Atkinson" algoritması + "Horror: Blood & Ash" paleti + hafif vinyet kullanıp bölünmüş çizgiyi kaydırarak detay kaybını kontrol edin.',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: 'Tahribatsız Düzenleme & Kapsam Kontrolü',
          summary:
            'Uygulanan tüm dither/efekt ayarları orijinal dosyaya dokunmadan katman verisi olarak saklanır ve dilediğinizde sıfırlanabilir.',
          bullets: [
            'Varsayılan ayarlar yalnızca seçili arka plan veya karaktere uygulanır.',
            '"Bu Görselin Tüm Kullanımlarına Uygula", "Tüm Arka Planlara Uygula" veya "Tüm Karakterlere Uygula" kapsam butonlarıyla tutarlılık sağlayın.',
            'Görsellerinizin şeffaflık (alpha) kanalı korunur; karakter spritelarında "Alpha Kesme" ve "Piksel Boyutu" ile kenar temizliği yapabilirsiniz.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Bir karakterin görünümünü "Klasik 4-renk" yaptıktan sonra "Tüm Karakterlere Uygula"ya basarak tüm cast’ı tek seferde aynı görsel dile kavuşturun.',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Web Audio Daktilo Sesi & Sahne Ritimleri',
          summary:
            'Harici ses dosyası gerektirmeyen sentetik Web Audio daktilo sesleriyle diyalog akışına dokunsal ritim kazandırın.',
          bullets: [
            'Adım 1’de küresel daktilo sesini (Sessiz, Klasik Daktilo, Yumuşak Klavye, Retro 8-Bit) ve hızını (10–120 ms) seçin.',
            'Adım 3’te belirli bir sahne için "Sahneye Özel" daktilo hızı/sesi tanımlayarak fısıltı veya gerilim anlarını yavaşlatın.',
            'Canlı Önizlemede "Daktilo Oynat" düğmesiyle sesi ve hızı anında dinleyin.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Genel projede "Yumuşak Klavye · 28 ms" kullanıp yalnızca telgraf veya bilgisayar ekranı sahnesinde "Retro 8-Bit · 18 ms" seçin.',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'Sahne Müzikleri, Süreklilik & Ses Dengesi',
          summary:
            'Sahne geçişlerinde müzik kesintisi yaşamamak için üçlü müzik modunu kullanın ve ses formatlarını optimize edin.',
          bullets: [
            'Önceki Müziği Sürdür: Menüden veya önceki sahneden gelen parçayı kesintisiz devam ettirir.',
            'Müziği Sessize Al: Gerilimli veya sessiz anlarda arka plan müziğini yumuşakça durdurur.',
            'Özel Ses Seç / Yükle: Sahneye özel müzik/ambiyans ekler; sıkıştırılmamış büyük WAV yerine MP3 veya OGG tercih etmek bellek dostudur.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Sahne 1’e yağmur ambiyansı (MP3/OGG) atayın, Sahne 2 ve 3’te "Önceki Müziği Sürdür" bırakın, kapı açılma anındaki Sahne 4’te "Müziği Sessize Al"ı seçin.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: 'Çoklu Dil, İntro & Export',
      title: 'Çoklu Dil, İntro, Kayıt ve Dışa Aktarma (.JSON / .HTML / .ZIP)',
      intro:
        'Oyununuzu ve editörünüzü birden çok dilde hazırlayın, geliştirici intronuzu ekleyin ve tek tıkla çevrimdışı oynanabilir paketlere dönüştürün.',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'Sahne Çoklu Dil, Sistem Dili Algılama & Pastel Temalar',
          summary:
            'Hem editör arayüzünü hem de oyununuzdaki sahne diyaloglarını çok dilli yönetin.',
          bullets: [
            'Sahne Editöründe "Yeni Dil Ekle" ile oyun içi ek diller (ES, FR, DE, JA vb.) oluşturup yan yana buton veya açılır menü seçici belirleyin; çevirisi boş sahneler ana dile düşer.',
            'Üst çubuktaki Ayarlar menüsünden editör arayüz dilini (TR, EN, ES, JA, FR) seçebilirsiniz. İlk açılışta sistem dili desteklenen 5 dilden biriyse otomatik seçilir, dışındaysa EN açılır.',
            'Ayarlar içinden 5 pastel tema (Ghibli Meadow, Sakura Breeze, Moonlit Lavender, Sunlit Apricot, Seafoam Harbor) veya 3 klasik temadan birini seçin.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Ana dili Türkçe kurguladıktan sonra "en" dilini ekleyip oynatıcı stilini "Açılır Menü" yapın; çevirisi henüz bitmeyen yan sahneler boş kalsa da oyun hatasız çalışır.',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: 'Geliştirici Fotoğraf / GIF İntrosu & Süre Ayarı',
          summary:
            'Oyununuz başlarken Ana Menüden hemen önce kendi stüdyo logonuzu, çiziminizi veya animasyonlu GIF’inizi gösterebilirsiniz.',
          bullets: [
            'Adım 2 > Geliştirici Fotoğraf / GIF İntrosu bölümünden PNG, JPG, GIF veya WebP dosyanızı yükleyin ya da havuzdan seçin.',
            'Gösterim süresini saniye cinsinden ayarlayın (ör. 2.5 veya 3 saniye).',
            'İntro görseli hem editör içindeki Tam Oyun Oynatıcısında hem de dışa aktarılan .html / .zip oyunlarında otomatik oynatılır.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            '1280×720 boyutunda şeffaf veya koyu zeminli bir stüdyo amblemi (GIF/PNG) yükleyip süresini 2.5 sn olarak belirleyin.',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'IndexedDB Otomatik Kayıt & .JSON Yedekleme',
          summary:
            'TaleBound yaptığınız her değişikliği tarayıcınızın yerel IndexedDB veritabanına anında kaydeder.',
          bullets: [
            'Sayfayı yenileseniz bile tema, menü, sahneler, Hakkında profili ve tüm medya dosyaları kaldığınız yerden yüklenir.',
            'Farklı bir cihaza geçmek veya sürüm arşivi almak için üst çubuktaki "Dışa Aktar (.json)" ile tüm projeyi + medyaları tek JSON dosyasına kaydedin.',
            'Sonradan "İçe Aktar" ile bu .json yedeğini saniyeler içinde geri yükleyin.',
          ],
          exampleLabel: 'Uygulamalı Örnek',
          exampleText:
            'Büyük bir bölüm eklemeden önce "Dışa Aktar (.json)" ile tarihli bir yedek alın (ör. oyunum-v1.json); tarayıcı önbelleğini temizleseniz bile projeniz güvende olur.',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: '~150 MB Hedef Boyut, .HTML / .ZIP Export & Yayınlama',
          summary:
            'Adım 5’te projenizi tek dosya HTML veya medya klasörlü ZIP paketi olarak dışa aktarın.',
          bullets: [
            'Tek Dosya .HTML: Tüm medya varlıkları tekilleştirilip Base64 olarak gömülür. Çift tıklayıp internet olmadan doğrudan oynanır; küçük/orta projeler için idealdir.',
            'HTML + Medya Klasörü (.ZIP): Görseller ve sesler orijinal kalitesinde assets/ klasörüne konur (Base64 şişmesi olmaz). Büyük projeler için önerilir.',
            'Akıcı yükleme için toplam paket boyutunu ~150 MB altında tutmanız önerilir (büyük görsellerde güvenli ölçekleme ve seslerde MP3/OGG kullanın). .ZIP içeriğini GitHub Pages veya itch.io’ya yükleyerek anında yayınlayabilirsiniz.',
          ],
          exampleLabel: 'GitHub Pages / itch.io İpucu',
          exampleText:
            '.ZIP paketini açtığınızda çıkan index.html ve assets/ klasörünü GitHub deponuzun köküne veya itch.io HTML5 yükleme alanına bırakmanız yeterlidir.',
          targetStep: 5,
        },
      ],
    },
  ],
  en: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'Quick Start & Main Menu',
      title: 'Quick Start and Main Menu Design',
      intro:
        'Pick your story mood in minutes, configure the title screen, and verify changes live in the right-hand preview.',
      cards: [
        {
          id: 'genre-templates',
          title: 'Genre & Theme Templates',
          summary:
            'In Step 1, start from Horror, Comedy, Drama, or Sci-Fi templates to load balanced palette, font, and dialogue box defaults.',
          bullets: [
            'Each template sets coordinated background, border, text, and accent colors.',
            'Customize dialogue box border style (pixel-stepped, double-frame, thin-solid, rounded, minimal) and opacity freely.',
            'Check the Live Preview > Theme tab to inspect sample narration and choice buttons in real time.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'For a quiet mystery story, pick the "Drama" template, set box opacity to 88%, and choose a serif font for comfortable reading.',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'Title, Subtitle & Vertical Hierarchical Menu',
          summary:
            'In Step 2, configure your game title, subtitle, backdrop, and menu music. Menu buttons always stack in a clean vertical hierarchy.',
          bullets: [
            'Start Game (plus Continue when save data exists), Settings, and Credits are always arranged vertically.',
            'Align the vertical button stack to the Left, Center, or Right to frame your background artwork cleanly.',
            'Toggle Settings and Credits sub-screens and fill in creator, art/audio, and special thanks details.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'If the focal character on your menu artwork sits on the right, switch button alignment to "Left" so buttons never cover the artwork.',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'Button Borders, Save Resume & Live Preview',
          summary:
            'Fine-tune menu button border style, thickness, corner radius, and normal/hover colors to match your game world.',
          bullets: [
            'Switch between pixel-stepped, sharp-line, rounded, or borderless menu buttons.',
            'Player progress auto-saves in browser storage; returning players see a Continue option right on the main menu.',
            'Use Live Preview > Main Menu to test menu music, Settings, and Credits without leaving the editor.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'For a Sci-Fi game, pair a 1px sharp-line border with dark translucent fills and crisp cyan hover highlights.',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'Media, Drag-Drop & Nodes',
      title: 'Media & Folders, Drag-and-Drop, and Node / Child Scene Editor',
      intro:
        'Organize deduplicated media assets in virtual folders, drag files onto scenes or nodes, and build branching narratives.',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'Media & Folders Window and Deduplicated assetId Pool',
          summary:
            'Open "Media & Folders" in the top step bar to browse virtual directories while keeping storage compact.',
          bullets: [
            'Organize files inside backgrounds/, characters/, audio/, misc/ or create custom folders and move files between them.',
            'Filter assets quickly by folder, media type, or filename.',
            'Even if the same file is reused across ten scenes, SHA-256 hashing links everything to one deduplicated assetId.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Create a "backgrounds/chapter-1" folder and reuse the hallway backdrop across multiple scenes without duplicating file weight.',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'Drag-and-Drop Asset Assignment',
          summary:
            'Drag images or audio directly from the Media window or your computer onto preview stages, slots, and scene nodes.',
          bullets: [
            'Drop an image onto the Live Preview stage to assign the active scene background immediately.',
            'Drop a sprite onto a character card slot; enable "Pixel Art: Sharp Edges" for crisp pixel graphics.',
            'In Node Graph view, drop an image straight onto any scene node card to set its background.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Keep Media & Folders open and drag your character PNG from characters/ directly onto the scene character sprite box.',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'Node Graph & Child Scene Hierarchy',
          summary:
            'Switch from "List" to "Node Graph" in Step 3 to visually structure branches and child scenes.',
          bullets: [
            'Add player choices via "Add Choice / Branch" and link to an existing scene or generate a new Child scene in one click.',
            'For linear scenes without choices, pick the Next Scene target or finish the story.',
            'Use "Auto Layout" anytime to neatly arrange your branching scene graph.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'On your "Station Door" scene, add "Knock" and "Peek Through Window" choices, clicking "Create New Child Scene" for each branch.',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'Percentage-Based A → B Motion & Location Paths',
          summary:
            'Animate character entrances and walks using resolution-independent X%/Y% coordinates and reusable location waypoints.',
          bullets: [
            'Click "Pick Point A" and "Pick Point B" to place coordinates on stage, or drag the A/B pins directly.',
            'Bind Start/End positions to built-in waypoints or custom filesystem-style paths like konumlar/doorway.',
            'Configure duration (ms), timing mode (with scene or before dialogue), and horizontal flip (Auto/Normal/Flipped).',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Set Point A to (-10%, 58%) and Point B to (50%, 58%) with "Show dialogue after motion finishes" so the character walks in before speaking.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'Dither, Audio & Typewriter',
      title: 'Dither & Retro Visual Effects Studio, Audio, and Typewriter',
      intro:
        'Apply non-destructive retro dithering and color palettes while tuning synthetic typewriter keys and scene music.',
      cards: [
        {
          id: 'dither-lab',
          title: 'Dither & Retro Visual Effects Studio',
          summary:
            'Open Visual Effects / Dither Lab in Step 2 or Step 3 to stylize backgrounds and characters in real time.',
          bullets: [
            'Choose Ordered Matrix (Bayer 2×2–16×16, Blue Noise) or Error Diffusion (Floyd-Steinberg, Atkinson, Stucki, Sierra).',
            'Explore classic palettes (Game Boy, CGA, C64, NES, PICO-8, Mac 1-Bit, Sepia Noir) and mood presets.',
            'Compare results instantly with "Hold: Before / After" and the interactive Split Compare slider.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Try "Atkinson" dithering with "Horror: Blood & Ash" and mild vignette on a corridor backdrop, then drag the split slider to inspect detail.',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: 'Non-Destructive Layering & Application Scope',
          summary:
            'Effects never overwrite your source blobs in IndexedDB and can be adjusted or reset cleanly at any time.',
          bullets: [
            'Slider tweaks affect only the selected background or character layer by default.',
            'Use Scope buttons ("All Uses of This Image", "All Backgrounds", or "All Characters") to unify visual direction.',
            'Alpha transparency stays intact; tune Alpha Cutout and Pixel Size for crisp sprite silhouettes.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Style one sprite with a 4-color handheld palette, then click "Apply to All Characters" to keep your whole cast cohesive.',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Web Audio Typewriter Sound & Pacing',
          summary:
            'Generate crisp keystroke audio directly in the browser via Web Audio API without extra audio files.',
          bullets: [
            'Set the global sound (None, Classic Typewriter, Soft Keyboard, Retro 8-Bit) and typing speed (ms) in Step 1.',
            'Override speed and sound per scene in Step 3 for whispered lines or urgent alerts.',
            'Test pacing immediately using "Replay Typewriter" in the preview panel.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Use "Soft Keyboard · 28 ms" globally and switch to "Retro 8-Bit · 18 ms" on a terminal log scene.',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'Scene Music Continuity & Audio Balance',
          summary:
            'Control background audio flow across scenes without jarring cuts and keep audio sizes light.',
          bullets: [
            'Continue Previous Music: Seamlessly carries menu or prior-scene music forward.',
            'Mute Music: Cleanly silences music for tense or quiet beats.',
            'Custom Audio: Assign scene-specific tracks; prefer MP3 or OGG over huge uncompressed WAV files.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Assign rain ambience to Scene 1, keep Scene 2–3 on "Continue Previous", and mute music in Scene 4 right before a reveal.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: 'Languages, Intro & Export',
      title: 'Multi-Language, Developer Intro, Saving, and Export (.JSON / .HTML / .ZIP)',
      intro:
        'Localize stories and workspace preferences, add your studio intro image/GIF, and ship standalone HTML or ZIP builds.',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'Scene Languages, System Detection & Pastel Themes',
          summary:
            'Translate game scenes for players and configure the 5-language editor + pastel workspace themes.',
          bullets: [
            'In Step 3, add extra game languages (ES, FR, DE, JA, etc.) and pick Side-by-Side Buttons or Collapsible Dropdown; blank scenes safely fall back to primary text.',
            'Open Settings in the top bar to pick the editor language (TR, EN, ES, JA, FR). First launch auto-detects system language and defaults to EN for unsupported locales.',
            'Choose between 5 eye-friendly pastel themes (Ghibli Meadow, Sakura Breeze, Moonlit Lavender, Sunlit Apricot, Seafoam Harbor) and 3 classic themes.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Write your primary story in English, add "es" translations per scene, and choose the Collapsible Dropdown switcher for a compact player bar.',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: 'Developer Photo / GIF Intro & Duration',
          summary:
            'Display your own studio logo, illustration, or animated GIF right before the Main Menu appears.',
          bullets: [
            'In Step 2 > Developer Photo / GIF Intro, upload PNG, JPG, GIF, or WebP artwork or pick one from the pool.',
            'Set your preferred duration in seconds (for example 2.5s or 3s).',
            'Your intro automatically plays in the Full Game Player and inside exported .html and .zip builds.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Upload a crisp 16:9 studio emblem GIF and set its duration to 2.5 seconds for a clean opening beat.',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'IndexedDB Auto-Save & .JSON Project Backup',
          summary:
            'Every edit auto-saves locally into browser IndexedDB so you never lose work on reload.',
          bullets: [
            'Themes, scenes, character paths, About profile edits, and media blobs stay intact across browser refreshes.',
            'Use "Export (.json)" in the top bar to download a portable single-file project + media backup.',
            'Use "Import" anytime to restore a .json backup onto another browser or computer.',
          ],
          exampleLabel: 'Practical Example',
          exampleText:
            'Export a dated .json backup before major story rewrites so you can roll back or move between devices effortlessly.',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: '~150 MB Target Size, .HTML / .ZIP Export & Publishing',
          summary:
            'In Step 5, package your finished story as a standalone HTML file or a clean ZIP bundle with an assets/ folder.',
          bullets: [
            'Single-File .HTML: Deduplicates and embeds media as Base64 into one offline-playable file—great for small/medium games.',
            'HTML + Media Folder (.ZIP): Stores media at original quality inside assets/ alongside index.html—best for larger projects.',
            'Aim to keep total export size under ~150 MB (use safe image optimization and MP3/OGG audio). Deploy the ZIP contents directly to GitHub Pages or itch.io.',
          ],
          exampleLabel: 'GitHub Pages / itch.io Tip',
          exampleText:
            'Unzip the package and upload index.html + the assets/ folder to your GitHub Pages branch or itch.io HTML5 embed slot.',
          targetStep: 5,
        },
      ],
    },
  ],
  es: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'Inicio Rápido y Menú',
      title: 'Inicio Rápido y Diseño del Menú Principal',
      intro:
        'Define la atmósfera de tu historia en minutos, diseña la pantalla de título y pruébala en vivo a la derecha.',
      cards: [
        {
          id: 'genre-templates',
          title: 'Plantillas de Género y Tema',
          summary:
            'En el Paso 1, elige Terror, Comedia, Drama o Sci-Fi para cargar paleta, tipografía y estilo de cuadro equilibrados.',
          bullets: [
            'Cada plantilla configura fondo, borde, texto y color de acento armonizados.',
            'Ajusta el estilo del borde del cuadro de diálogo y su opacidad libremente.',
            'Comprueba diálogos y botones de ejemplo al instante en Vista Previa > Tema.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Para un misterio tranquilo, elige "Drama", fija la opacidad del cuadro al 88% y usa una fuente serif legible.',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'Título, Subtítulo y Menú Vertical Jerárquico',
          summary:
            'En el Paso 2 configura título, subtítulo, fondo y música. Los botones del menú siempre se apilan verticalmente.',
          bullets: [
            'Iniciar Juego (y Continuar si hay partida guardada), Ajustes y Créditos se ordenan en columna vertical.',
            'Alinea el bloque vertical a la Izquierda, Centro o Derecha según tu ilustración.',
            'Activa o desactiva Ajustes y Créditos y rellena autoría y agradecimientos.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Si tu personaje principal ocupa el lado derecho del fondo, alinea los botones a la "Izquierda" para equilibrar la composición.',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'Bordes de Botones, Continuar Partida y Vista Previa',
          summary:
            'Personaliza grosor, radio, estilo de borde y colores normal/hover de los botones del menú.',
          bullets: [
            'Alterna entre bordes pixelados, línea nítida, redondeados o sin borde.',
            'El progreso del jugador se guarda en el navegador y habilita Continuar desde el menú principal.',
            'Prueba la música y las subpantallas desde Vista Previa > Menú Principal sin salir del editor.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'En un proyecto Sci-Fi, combina borde fino (1px) con fondo translúcido oscuro y acento cian al pasar el cursor.',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'Medios, Arrastre y Nodos',
      title: 'Medios y Carpetas, Arrastrar y Soltar y Editor de Nodos / Child',
      intro:
        'Organiza archivos deduplicados en carpetas virtuales, arrastra medios a las escenas y construye ramas narrativas.',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'Ventana Medios y Carpetas y Pool assetId Único',
          summary:
            'Abre "Medios y Carpetas" en la barra de pasos para gestionar directorios virtuales sin duplicar memoria.',
          bullets: [
            'Usa backgrounds/, characters/, audio/, misc/ o crea carpetas nuevas y mueve archivos entre ellas.',
            'Filtra por carpeta, tipo de archivo o nombre.',
            'El hash SHA-256 vincula archivos repetidos a un único assetId sin duplicarlos.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Crea "backgrounds/acto-1" y reutiliza un pasillo en cinco escenas sin aumentar el tamaño de exportación.',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'Asignación Rápida por Arrastrar y Soltar',
          summary:
            'Arrastra imágenes o audios desde Medios o tu equipo directamente al escenario, personajes o nodos.',
          bullets: [
            'Suelta una imagen sobre la Vista Previa para cambiar el fondo de la escena activa.',
            'Suelta un sprite en la tarjeta del personaje y activa "Pixel Art: Bordes Nítidos" si corresponde.',
            'En el Gráfico de Nodos, suelta imágenes directamente sobre una tarjeta de escena.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Deja abierta la ventana de Medios y arrastra tu sprite PNG directamente al recuadro del personaje en la escena.',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'Gráfico de Nodos y Jerarquía de Escenas Child',
          summary:
            'Cambia de Lista a Gráfico de Nodos en el Paso 3 para conectar elecciones y escenas secundarias.',
          bullets: [
            'Añade opciones de jugador y enlázalas a una escena existente o crea una escena Child en un clic.',
            'Define la Siguiente Escena lineal cuando no haya decisiones.',
            'Pulsa "Auto Diseño" para ordenar automáticamente todo el árbol narrativo.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Añade dos opciones ("Llamar a la puerta" y "Observar") y genera una escena Child distinta para cada una.',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'Movimiento A → B en Porcentaje y Rutas de Ubicación',
          summary:
            'Anima personajes usando coordenadas X%/Y% independientes de la resolución y puntos de ubicación guardados.',
          bullets: [
            'Usa "Marcar Punto A" y "Marcar Punto B" o arrastra los marcadores sobre el escenario.',
            'Elige ubicaciones integradas o crea rutas propias como konumlar/entrada.',
            'Configura duración (ms), sincronización y volteo horizontal automático o manual.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Coloca A en (-10%, 58%) y B en (50%, 58%) con "Mostrar diálogo tras finalizar movimiento".',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'Dither, Audio y Teclado',
      title: 'Estudio Dither y Retro, Audio y Máquina de Escribir',
      intro:
        'Aplica efectos retro no destructivos y combina sonido sintético de máquina de escribir con música continua.',
      cards: [
        {
          id: 'dither-lab',
          title: 'Laboratorio Dither y Efectos Retro',
          summary:
            'Estiliza fondos y sprites en tiempo real desde los Pasos 2 y 3.',
          bullets: [
            'Elige algoritmos Bayer, Blue Noise, Floyd-Steinberg, Atkinson, Stucki o Sierra.',
            'Prueba paletas clásicas (Game Boy, CGA, C64, NES, PICO-8, Sepia) y preajustes por género.',
            'Compara con "Mantener: Antes / Después" y la línea divisoria interactiva.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Aplica tramado Atkinson con paleta Sepia en un recuerdo y desliza el comparador dividido para revisar contraste.',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: 'Edición No Destructiva y Alcance de Aplicación',
          summary:
            'Los medios originales en IndexedDB no se alteran; los filtros se aplican de forma reversible.',
          bullets: [
            'Los deslizadores ajustan solo la capa seleccionada por defecto.',
            'Usa los botones de alcance para aplicar a todos los usos de una imagen, todos los fondos o todos los personajes.',
            'La transparencia alpha de los sprites se conserva intacta.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Configura un estilo retro en un personaje y pulsa "Aplicar a Todos los Personajes" para unificar todo el elenco.',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Sonido Web Audio de Máquina de Escribir',
          summary:
            'Genera sonidos de tecla en vivo sin archivos de audio externos.',
          bullets: [
            'Define sonido global (Clásico, Teclado Suave, Retro 8-Bit, Silencio) y velocidad en el Paso 1.',
            'Sobrescribe velocidad y sonido en escenas concretas desde el Paso 3.',
            'Pruébalo al instante con "Reproducir Máquina" en la vista previa.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Usa Teclado Suave a 28 ms en toda la obra y Retro 8-Bit a 18 ms en escenas de computadora.',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'Continuidad Musical y Equilibrio de Audio',
          summary:
            'Controla transiciones de música entre escenas sin cortes bruscos.',
          bullets: [
            'Continuar Música Anterior mantiene la pista sonando entre escenas.',
            'Silenciar Música detiene la pista en escenas tensas.',
            'Audio Propio asigna pistas específicas; prefiere MP3 u OGG frente a WAV pesados.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Pon lluvia en la Escena 1, continúa en las Escenas 2–3 y silencia en la Escena 4 antes del giro narrativo.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: 'Idiomas, Intro y Export',
      title: 'Idiomas, Intro, Guardado y Exportación (.JSON / .HTML / .ZIP)',
      intro:
        'Gestiona traducciones, añade tu intro visual, protege tu proyecto en IndexedDB y exporta paquetes listos para publicar.',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'Idiomas de Escena, Detección del Sistema y Temas Pastel',
          summary:
            'Traduce tus escenas para jugadores y ajusta los 5 idiomas y 5 temas pastel del editor.',
          bullets: [
            'En el Paso 3 añade idiomas de juego extra y elige botones o menú desplegable; las escenas sin traducir usan el idioma principal.',
            'En Ajustes elige el idioma del editor (TR, EN, ES, JA, FR); al iniciar sin preferencia guardada se detecta el idioma del sistema (EN por defecto fuera de esos 5).',
            'Selecciona cualquiera de los 5 temas pastel (Ghibli Meadow, Sakura Breeze, Moonlit Lavender, Sunlit Apricot, Seafoam Harbor) o 3 temas clásicos.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Escribe en español como idioma principal y añade inglés ("en") por escena con selector desplegable.',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: 'Intro de Foto / GIF del Desarrollador',
          summary:
            'Muestra tu logotipo, ilustración o GIF animado justo antes del Menú Principal.',
          bullets: [
            'En el Paso 2 sube o elige un PNG, JPG, GIF o WebP para la intro del desarrollador.',
            'Define la duración en segundos según necesites.',
            'Se reproducirá automáticamente tanto en el reproductor interno como en los juegos exportados.',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Sube un emblema animado GIF de tu estudio con una duración de 2.5 segundos.',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'Auto-Guardado IndexedDB y Respaldo .JSON',
          summary:
            'Cada cambio se guarda automáticamente en IndexedDB y puede respaldarse en un archivo .json.',
          bullets: [
            'Tema, escenas, perfil Acerca de y medios sobreviven a recargas del navegador.',
            'Usa "Exportar (.json)" en la barra superior para guardar proyecto y medios juntos.',
            'Restaura proyectos en otro navegador mediante "Importar".',
          ],
          exampleLabel: 'Ejemplo Práctico',
          exampleText:
            'Descarga un respaldo .json antes de reescribir un capítulo importante para conservar un punto seguro.',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: 'Objetivo ~150 MB, Exportación .HTML / .ZIP y Publicación',
          summary:
            'En el Paso 5 elige HTML único autónomo o paquete ZIP con carpeta assets/.',
          bullets: [
            'HTML Único (.html): Incrusta medios deduplicados en Base64 para jugar sin conexión con doble clic.',
            'Paquete ZIP (.zip): Guarda index.html y assets/ sin sobrecarga Base64; ideal para proyectos grandes.',
            'Procura mantener el tamaño total bajo ~150 MB usando MP3/OGG y optimización segura de imágenes. Sube el ZIP descomprimido a GitHub Pages o itch.io.',
          ],
          exampleLabel: 'Consejo GitHub Pages / itch.io',
          exampleText:
            'Extrae el .zip y sube index.html junto a la carpeta assets/ a GitHub Pages o al cargador HTML5 de itch.io.',
          targetStep: 5,
        },
      ],
    },
  ],
  ja: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'クイックスタート・メニュー',
      title: 'クイックスタートとメインメニュー設計',
      intro:
        '数分で作品の雰囲気を選び、タイトル画面を整え、右側のライブプレビューですぐ確認できます。',
      cards: [
        {
          id: 'genre-templates',
          title: 'ジャンル＆テーマテンプレート',
          summary:
            'ステップ1でホラー、コメディ、ドラマ、SFから選ぶと、配色・書体・メッセージ枠が自動設定されます。',
          bullets: [
            '各テンプレートに調和の取れた背景・枠線・文字・アクセント色が用意されています。',
            '枠線スタイルや背景の不透明度を自由に調整できます。',
            '右側の「ライブプレビュー > テーマ」で即座に見た目を確認できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '静かなミステリーなら「ドラマ」を選び、枠不透明度を88%、書体を明朝系に設定すると落ち着いた読み心地になります。',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'タイトル・縦並び階層メニュー配置',
          summary:
            'ステップ2でタイトルやメニューBGMを設定します。メニューボタンは常に縦一列の階層で並びます。',
          bullets: [
            '「ゲームを始める」（セーブ時は「つづきから」）、「設定」、「クレジット」が必ず縦に並びます。',
            'ボタン列の位置を左・中央・右から選んで背景イラストに合わせられます。',
            '設定やクレジット画面の有効/無効と内容を編集できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '背景イラストの右側に人物がいる場合は、ボタン配置を「左」にして重なりを防ぎます。',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'ボタン枠設定・続きから再開・プレビュー',
          summary:
            '枠線スタイル、太さ、角丸、通常/ホバー色を作品に合わせて細かく調整できます。',
          bullets: [
            'ピクセル段差、細線、角丸、枠なしから選択できます。',
            '進行状況はブラウザに保存され、次回起動時にメインメニューから再開できます。',
            '「ライブプレビュー > メインメニュー」でBGMや設定画面をその場で試せます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            'SF作品では1pxのシャープ枠線と暗め半透明背景、ホバー時のシアン強調が映えます。',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'メディア・D&D・ノード',
      title: 'メディア＆フォルダ、ドラッグ＆ドロップ、ノード / Childシーン編集',
      intro:
        '重複排除された素材を仮想フォルダで整理し、ドラッグ＆ドロップと分岐ノードで物語を組み立てます。',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'メディア＆フォルダ画面と単一 assetId プール',
          summary:
            '上部タブの「メディア＆フォルダ」から仮想フォルダ管理を開き、素材を重複なく保管します。',
          bullets: [
            'backgrounds/、characters/、audio/、misc/ に加え、自由なフォルダ作成と移動が可能です。',
            'フォルダや種別・ファイル名で素早く絞り込めます。',
            '同じファイルを複数シーンで使っても SHA-256 により単一 assetId として一度だけ保存されます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '「backgrounds/chapter1」を作成して共通の廊下背景を複数シーンに割り当てても容量は増えません。',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'ドラッグ＆ドロップによる素早い割り当て',
          summary:
            'メディア画面やPCフォルダから画像・音声を直接ステージやノードへドロップできます。',
          bullets: [
            '画像をライブプレビュー画面へドロップすると即座にシーン背景に設定されます。',
            'キャラクター枠に立ち絵をドロップし、ドット絵なら「ピクセルアート：輪郭くっきり」を有効にします。',
            'ノードグラフ表示では、画像を各シーンノードに直接ドロップして背景指定できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            'メディア画面を開いたまま characters/ の立ち絵PNGをキャラ枠へドラッグするだけです。',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'ノードグラフ＆子（Child）シーン階層',
          summary:
            'ステップ3で「リスト」から「ノードグラフ」へ切り替え、選択肢と分岐を視覚的に繋ぎます。',
          bullets: [
            '「選択肢 / 分岐を追加」から既存シーンへの接続や新規Childシーン作成が1クリックで行えます。',
            '選択肢がない場合は「次のシーン」で一本道の進行やエンディングを指定できます。',
            '「自動レイアウト」でノード配置をきれいに整列できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '「駅の扉」シーンに「ノックする」「窓から覗く」を追加し、それぞれ新規Childシーンを作成します。',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'パーセント基準の A → B 移動と位置パス',
          summary:
            '解像度に依存しない X%/Y% 座標と登録済み位置パスでキャラクターを滑らかに動かします。',
          bullets: [
            '「地点 A を指定」「地点 B を指定」またはステージ上のピンをドラッグして座標を決めます。',
            '組み込み位置や「konumlar/doorway」のようなカスタム位置パスを再利用できます。',
            '移動時間(ms)、セリフとのタイミング、自動/手動の左右反転を設定できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            'Aを(-10%, 58%)、Bを(50%, 58%)にし、「移動完了後にセリフを表示」を選ぶと登場演出が作れます。',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'ディザ・音声・タイプ音',
      title: 'ディザ＆レトロ視覚効果スタジオ、BGM、タイプ音',
      intro:
        '元画像を傷めずにレトロな減色・ディザ表現を加え、Web Audioタイプ音と音楽の流れを整えます。',
      cards: [
        {
          id: 'dither-lab',
          title: 'ディザ＆レトロ視覚効果スタジオ',
          summary:
            'ステップ2・3のディザラボでリアルタイムにレトロ風加工を行えます。',
          bullets: [
            'Bayer、ブルーノイズ、Floyd-Steinberg、Atkinson、Stucki、Sierra など豊富な方式を搭載。',
            'Game Boy、CGA、C64、NES、PICO-8、セピアなどのパレットやジャンル別プリセットを用意。',
            '「長押し比較」や「分割比較」スライダーで元画像と仕上がりを確認できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            'ホラー背景に「Atkinson」＋「Blood & Ash」パレット＋軽いビネットを適用し、分割線で質感を確認します。',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: '非破壊編集と適用範囲コントロール',
          summary:
            'エフェクトは設定として保存されるため、IndexedDB内の元データは無傷のまま保持されます。',
          bullets: [
            '通常は選択中レイヤーのみに適用されます。',
            '「この画像の全使用箇所」「すべての背景」「すべてのキャラクター」ボタンで一括統一も可能です。',
            '立ち絵の透過チャンネルは保持され、アルファ境界も調整できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '1人の立ち絵を4色パレット風にした後、「すべてのキャラクターに適用」で全員の画風を統一できます。',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Web Audio タイプライター音と表示速度',
          summary:
            '音声ファイル不要のWeb Audio合成音で、文字送りに心地よいリズムを付けます。',
          bullets: [
            'ステップ1で全体のキー音（クラシック、ソフト、レトロ8-Bit、なし）と速度(ms)を決めます。',
            'ステップ3ではシーン個別に速度や音色を切り替えられます。',
            '「タイプ演出再生」ボタンでいつでも聞き直せます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '通常シーンは「ソフトキーボード · 28 ms」、端末画面のシーンだけ「レトロ 8-Bit · 18 ms」にします。',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'シーンBGMの連続性と音声バランス',
          summary:
            'シーン切り替え時の音楽途切れを防ぎ、容量効率の良い音声構成を保ちます。',
          bullets: [
            '「前の音楽を継続」でメニューや前シーンのBGMを途切れず再生します。',
            '「音楽をミュート」で緊迫した無音演出を作れます。',
            '「独自音声」設定時は容量の大きいWAVよりMP3やOGGが推奨されます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            'シーン1に雨音を設定し、シーン2・3は継続、扉を開くシーン4でミュートにするとメリハリが出ます。',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: '多言語・イントロ・書き出し',
      title: '多言語、開発者イントロ、保存、書き出し (.JSON / .HTML / .ZIP)',
      intro:
        'ゲーム言語とエディタ環境を整え、オリジナルイントロを設定して配布可能なパッケージへ出力します。',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'シーン多言語、システム言語自動判定＆パステルテーマ',
          summary:
            '作品のセリフ多言語化と、5言語・5パステルテーマのエディタ設定を管理します。',
          bullets: [
            'ステップ3で追加ゲーム言語を登録し、ボタンまたはドロップダウン切替を設定できます（未翻訳シーンは主言語へ自動フォールバック）。',
            '上部「設定」からエディタ言語（TR/EN/ES/JA/FR）を選択可能。初回はシステム言語を自動判定し、対象外の場合は英語になります。',
            '5種類のパステルテーマ（Ghibli Meadow、Sakura Breeze、Moonlit Lavender、Sunlit Apricot、Seafoam Harbor）とクラシック3種から選べます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '主言語を日本語にし、英語("en")を追加してプレイヤー切替をドロップダウンに設定します。',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: '開発者画像 / GIF イントロと再生時間',
          summary:
            'メインメニュー表示前に、自作のスタジオロゴやアニメーションGIFを表示できます。',
          bullets: [
            'ステップ2の「開発者画像 / GIF イントロ」から PNG/JPG/GIF/WebP をアップロードまたは選択します。',
            '表示時間（秒）を好みに合わせて指定します。',
            'フルプレイヤーおよび書き出した .html / .zip ゲームで自動再生されます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '16:9比率のスタジオロゴGIFを登録し、再生時間を2.5秒に設定します。',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'IndexedDB 自動保存＆ .JSON バックアップ',
          summary:
            'すべての変更はブラウザの IndexedDB に即時保存され、JSONで持ち出せます。',
          bullets: [
            '再読み込みしてもテーマ、シーン、制作者情報、素材プールが復元されます。',
            '上部の「書き出し (.json)」で全プロジェクトと素材を1つのバックアップファイルに保存できます。',
            '「読み込み」から別端末でも簡単に復元できます。',
          ],
          exampleLabel: '実践例',
          exampleText:
            '大きな構成変更の前に「書き出し (.json)」でバックアップを残しておくと安心です。',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: '目標サイズ ~150 MB、.HTML / .ZIP 出力と公開',
          summary:
            'ステップ5で単体HTMLファイルまたは assets/ フォルダ付きZIPを書き出せます。',
          bullets: [
            '単体 HTML (.html): 全素材を重複排除してBase64埋め込み。オフラインでダブルクリック再生でき、中小規模作品に最適です。',
            'ZIP パッケージ (.zip): 元画質の素材を assets/ に格納するため肥大化せず、大規模作品に向いています。',
            '快適動作のため全体容量は ~150 MB 未満を推奨（画像最適化やMP3/OGG活用）。展開した中身をそのまま GitHub Pages や itch.io へ公開できます。',
          ],
          exampleLabel: 'GitHub Pages / itch.io ヒント',
          exampleText:
            '.zip を解凍した index.html と assets/ フォルダをそのまま GitHub Pages や itch.io のHTML5枠へアップロードします。',
          targetStep: 5,
        },
      ],
    },
  ],
  fr: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'Démarrage & Menu',
      title: 'Démarrage Rapide et Design du Menu Principal',
      intro:
        'Choisissez l’ambiance de votre récit en quelques minutes, configurez l’écran-titre et testez-le en direct.',
      cards: [
        {
          id: 'genre-templates',
          title: 'Modèles de Genre & Thème',
          summary:
            'À l’étape 1, partez d’Horreur, Comédie, Drame ou Sci-Fi pour obtenir palette, police et boîte de dialogue harmonisées.',
          bullets: [
            'Chaque modèle règle fond, bordure, texte et couleur d’accent.',
            'Personnalisez librement le style de bordure et l’opacité de la boîte.',
            'Vérifiez dialogues et choix exemple instantanément dans Aperçu > Thème.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Pour un mystère posé, prenez le modèle « Drame », réglez l’opacité à 88% et optez pour une police serif.',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'Titre, Sous-titre et Menu Vertical Hiérarchique',
          summary:
            'À l’étape 2, réglez titre, sous-titre, décor et musique. Les boutons restent toujours empilés verticalement.',
          bullets: [
            'Commencer (et Continuer si une sauvegarde existe), Paramètres et Crédits suivent une hiérarchie verticale claire.',
            'Alignez la colonne de boutons à Gauche, Centre ou Droite selon votre illustration.',
            'Activez ou masquez Paramètres et Crédits et renseignez vos mentions.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Si l’illustration principale occupe la droite de l’écran, alignez la colonne de boutons à « Gauche ».',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'Bordures des Boutons, Reprise et Aperçu',
          summary:
            'Ajustez bordures, épaisseur, arrondi et couleurs normal/survol selon l’univers du jeu.',
          bullets: [
            'Passez entre styles pixelisé, trait net, arrondi ou sans bordure.',
            'La progression du joueur est conservée dans le navigateur avec reprise depuis le menu principal.',
            'Testez musique, Paramètres et Crédits dans Aperçu > Menu Principal sans quitter l’éditeur.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Pour un jeu Sci-Fi, associez une bordure fine (1px), un fond sombre translucide et un survol cyan.',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'Médias, Glisser & Nœuds',
      title: 'Médias & Dossiers, Glisser-Déposer et Éditeur de Nœuds / Child',
      intro:
        'Classez vos fichiers dédupliqués dans des dossiers virtuels, glissez-les sur les scènes et bâtissez des embranchements.',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'Fenêtre Médias & Dossiers et Pool assetId Unique',
          summary:
            'Ouvrez « Médias & Dossiers » dans la barre supérieure pour organiser vos fichiers sans doublons.',
          bullets: [
            'Utilisez backgrounds/, characters/, audio/, misc/ ou créez vos propres dossiers et déplacez vos fichiers.',
            'Filtrez rapidement par dossier, type ou nom.',
            'Le hachage SHA-256 associe un même fichier réutilisé à un seul assetId.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Créez « backgrounds/acte-1 » et réutilisez un décor de couloir sur plusieurs scènes sans alourdir l’export.',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'Assignation Rapide par Glisser-Déposer',
          summary:
            'Glissez images ou sons depuis Médias ou votre ordinateur vers la scène, les personnages ou les nœuds.',
          bullets: [
            'Déposez une image sur l’aperçu en direct pour changer immédiatement le fond de la scène active.',
            'Déposez un sprite dans la fiche personnage et activez « Pixel Art : Bords Nets » si besoin.',
            'En vue Nœuds, déposez une image directement sur la carte d’une scène.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Gardez Médias & Dossiers ouvert et glissez votre PNG de personnage directement dans l’emplacement sprite.',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'Graphe de Nœuds & Hiérarchie de Scènes Child',
          summary:
            'Basculez vers « Graphe de Nœuds » à l’étape 3 pour relier choix et scènes enfants.',
          bullets: [
            'Ajoutez des choix et reliez-les à une scène existante ou créez une scène Child en un clic.',
            'Définissez la scène suivante lorsqu’aucun choix n’est présent.',
            'Cliquez sur « Réorganiser » pour aligner automatiquement le graphe.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Ajoutez deux choix (« Frapper » et « Observer ») et générez une scène Child distincte pour chaque issue.',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'Mouvement A → B en Pourcentage & Repères de Lieu',
          summary:
            'Animez les personnages avec des coordonnées X%/Y% indépendantes de la résolution et des repères nommés.',
          bullets: [
            'Utilisez « Placer Point A » et « Placer Point B » ou glissez directement les repères sur la scène.',
            'Liez les positions à des repères intégrés ou personnalisés comme konumlar/entree.',
            'Réglez durée (ms), synchronisation et miroir horizontal.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Placez A à (-10%, 58%) et B à (50%, 58%) avec « Afficher le dialogue après le mouvement ».',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'Dither, Audio & Frappe',
      title: 'Studio Dither & Rétro, Audio et Machine à Écrire',
      intro:
        'Appliquez un tramage rétro non destructif et équilibrez son de frappe synthétique et musique de scène.',
      cards: [
        {
          id: 'dither-lab',
          title: 'Laboratoire Dither & Effets Visuels Rétro',
          summary:
            'Stylisez décors et personnages en temps réel depuis les étapes 2 et 3.',
          bullets: [
            'Choisissez entre Bayer, Bruit Bleu, Floyd-Steinberg, Atkinson, Stucki ou Sierra.',
            'Explorez les palettes classiques (Game Boy, CGA, C64, NES, PICO-8, Sépia) et préréglages.',
            'Comparez avec « Maintenir : Avant / Après » et la comparaison scindée.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Appliquez Atkinson avec une palette Sépia sur une scène souvenir puis ajustez le séparateur de comparaison.',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: 'Édition Non Destructive & Portée d’Application',
          summary:
            'Les fichiers originaux dans IndexedDB restent intacts ; les effets demeurent réversibles.',
          bullets: [
            'Par défaut, les réglages ne modifient que le calque sélectionné.',
            'Utilisez les boutons de portée pour appliquer à tous les usages d’une image, tous les fonds ou tous les personnages.',
            'La transparence alpha des sprites est préservée.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Stylisez un personnage puis cliquez sur « Appliquer à Tous les Personnages » pour unifier toute la distribution.',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Son de Frappe Web Audio & Rythme',
          summary:
            'Générez des sons de touches directement via Web Audio sans fichiers audio externes.',
          bullets: [
            'Choisissez le son global (Classique, Clavier Doux, Rétro 8-Bit, Aucun) et la vitesse (ms) à l’étape 1.',
            'Personnalisez vitesse et timbre sur une scène précise à l’étape 3.',
            'Testez immédiatement avec « Rejouer Frappe ».',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Gardez Clavier Doux · 28 ms par défaut et passez à Rétro 8-Bit · 18 ms sur une scène de terminal.',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'Continuité Musicale & Équilibre Sonore',
          summary:
            'Gérez les transitions musicales entre scènes sans coupure brutale.',
          bullets: [
            'Continuer la Musique Précédente prolonge le morceau en cours.',
            'Couper la Musique installe le silence lors d’un moment fort.',
            'Préférez MP3 ou OGG aux fichiers WAV volumineux pour garder un projet léger.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Ajoutez une ambiance de pluie à la Scène 1, continuez aux Scènes 2–3 puis coupez le son à la Scène 4.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: 'Langues, Intro & Export',
      title: 'Multilingue, Intro, Sauvegarde et Export (.JSON / .HTML / .ZIP)',
      intro:
        'Traduisez vos scènes, ajoutez votre intro studio et exportez des paquets autonomes prêts à publier.',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'Langues de Scène, Détection Système & Thèmes Pastel',
          summary:
            'Gérez les traductions du jeu ainsi que les 5 langues et 5 thèmes pastel de l’éditeur.',
          bullets: [
            'À l’étape 3, ajoutez des langues de jeu et choisissez boutons côte à côte ou menu déroulant (repli automatique si vide).',
            'Dans Paramètres, choisissez la langue de l’interface (TR, EN, ES, JA, FR) ; au premier lancement, la langue système est détectée automatiquement (EN par défaut hors ces 5).',
            'Profitez des 5 thèmes pastel (Ghibli Meadow, Sakura Breeze, Moonlit Lavender, Sunlit Apricot, Seafoam Harbor) et 3 thèmes classiques.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Rédigez en français comme langue principale puis ajoutez « en » par scène avec un sélecteur déroulant.',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: 'Intro Photo / GIF Développeur & Durée',
          summary:
            'Affichez votre logo, illustration ou GIF animé juste avant l’apparition du Menu Principal.',
          bullets: [
            'À l’étape 2, importez ou sélectionnez un fichier PNG, JPG, GIF ou WebP pour votre intro.',
            'Réglez la durée d’affichage en secondes.',
            'L’intro est jouée automatiquement dans le lecteur et dans les exports .html et .zip.',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Importez un emblème GIF 16:9 de votre studio avec une durée de 2,5 secondes.',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'Sauvegarde Auto IndexedDB & Backup .JSON',
          summary:
            'Chaque modification est enregistrée dans IndexedDB et exportable en sauvegarde .json.',
          bullets: [
            'Thème, scènes, fiche À propos et médias restent intacts après rechargement.',
            'Utilisez « Exporter (.json) » en haut pour archiver projet et médias.',
            'Restaurez sur n’importe quel navigateur via « Importer ».',
          ],
          exampleLabel: 'Exemple Pratique',
          exampleText:
            'Exportez un fichier .json daté avant une refonte majeure de votre scénario.',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: 'Taille Cible ~150 Mo, Export .HTML / .ZIP & Publication',
          summary:
            'À l’étape 5, générez un fichier HTML autonome ou une archive ZIP avec dossier assets/.',
          bullets: [
            'HTML Unique (.html) : médias dédupliqués intégrés en Base64 pour jouer hors ligne d’un double-clic.',
            'Archive ZIP (.zip) : index.html + assets/ en qualité originale sans surcoût Base64, idéale pour les grands projets.',
            'Visez un total sous ~150 Mo (MP3/OGG + optimisation sûre des grandes images). Publiez le contenu ZIP sur GitHub Pages ou itch.io.',
          ],
          exampleLabel: 'Astuce GitHub Pages / itch.io',
          exampleText:
            'Décompressez le .zip et publiez index.html avec le dossier assets/ sur GitHub Pages ou itch.io.',
          targetStep: 5,
        },
      ],
    },
  ],
  ru: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'Быстрый старт и меню',
      title: 'Быстрый старт и оформление главного меню',
      intro:
        'За пару минут выберите атмосферу игры, настройте титульный экран и сразу проверьте результат в живом предпросмотре справа.',
      cards: [
        {
          id: 'genre-templates',
          title: 'Выбор шаблона жанра и темы',
          summary:
            'На шаге 1 выберите шаблон «Ужасы», «Комедия», «Драма» или «Научная фантастика», чтобы одним нажатием задать палитру, шрифт и характер окна диалога.',
          bullets: [
            'Каждый жанр предлагает сбалансированную стартовую палитру фона, рамки, текста и акцента.',
            'Настраивайте стиль рамки (пиксельная ступенчатая, двойная, тонкая, скруглённая, плоская) и прозрачность.',
            'Смотрите пример диалога и вариантов ответа на вкладке «Живой предпросмотр > Тема».',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Для психологического детектива выберите шаблон «Драма», снизьте прозрачность окна до 88% и возьмите шрифт с засечками для спокойного темпа чтения.',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'Заголовок, подзаголовок и вертикальное меню',
          summary:
            'На шаге 2 задайте название игры, подзаголовок, фон и музыку меню. Кнопки главного меню всегда выстраиваются в читаемый вертикальный столбец.',
          bullets: [
            'Кнопки «Начать игру» (или «Продолжить» при наличии сохранения), «Настройки» и «Титры» всегда расположены друг под другом.',
            'Блок кнопок можно выровнять по левому краю, по центру или по правому краю сцены.',
            'Включайте и выключайте экраны «Настройки» и «Титры», добавляя автора, музыку и благодарности.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Если правая часть фонового изображения перегружена деталями, выровняйте кнопки по левому краю.',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'Стили рамок кнопок, сохранение прогресса и предпросмотр',
          summary:
            'Настраивайте стиль рамки кнопок меню, толщину, скругление углов и цвета в обычном состоянии и при наведении.',
          bullets: [
            'Переключайтесь между пиксельной рамкой, чёткой линией, скруглённым или безрамочным стилем.',
            'Прогресс игрока автоматически сохраняется; кнопка «Продолжить» возвращает к последней сцене.',
            'Проверяйте музыку, «Настройки» и «Титры» прямо на вкладке «Живой предпросмотр > Главное меню».',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Для ретро-игры подойдёт пиксельная рамка толщиной 2 px с контрастным цветом акцента при наведении.',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'Медиа, Drag & Drop и сцены',
      title: 'Медиа и папки, перетаскивание и редактор узлов / дочерних сцен',
      intro:
        'Организуйте изображения и аудио в виртуальных папках без дублирования, назначайте ресурсы перетаскиванием и стройте ветвящийся сюжет.',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'Медиа и папки и единый пул assetId',
          summary:
            'Все загруженные файлы хранятся в едином пуле IndexedDB по уникальному assetId. Повторный выбор одного файла не создаёт дубликат.',
          bullets: [
            'Раскладывайте файлы по виртуальным папкам (backgrounds/, characters/, audio/, misc/ или своим).',
            'Фильтруйте по типу (Все, Изображения, Аудио) и ищите по имени файла.',
            'Перед удалением используемого файла отображается точное число ссылок в проекте.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Сложите ночные фоны в папку backgrounds/night, чтобы быстро перетаскивать их на нужные сцены.',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'Быстрое назначение перетаскиванием (Drag & Drop)',
          summary:
            'Перетаскивайте файлы из окна медиа прямо на главное меню, фон сцены, узел графа или слот спрайта персонажа.',
          bullets: [
            'Перетаскивание изображения на фон сцены сразу обновляет сцену.',
            'Перетаскивание аудиофайла назначает музыку меню или фоновый звук сцены.',
            'Спрайт персонажа при перетаскивании сохраняет прозрачность и настройки пиксель-арта.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Перетащите PNG-спрайт героя с прозрачным фоном прямо на карточку персонажа в редакторе сцены.',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'Граф узлов и иерархия дочерних сцен (Child)',
          summary:
            'Переключайтесь между списком и графом узлов, чтобы визуально связывать выборы игрока, ветвления и дочерние сцены.',
          bullets: [
            'Добавляйте выборы с переходом на любую сцену или завершением истории.',
            'Автоматически упорядочивайте узлы кнопкой «Упорядочить узлы».',
            'Несвязанные выборы и отсутствующие ссылки подсвечиваются предупреждениями.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Создайте два дочерних исхода для ключевого решения в сцене и проверьте стрелки переходов на графе.',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'Движение A → B в процентах и пути позиций',
          summary:
            'Задавайте стартовую (A) и конечную (B) точки персонажа на сцене, длительность перемещения и время начала диалога.',
          bullets: [
            'Координаты задаются в процентах, поэтому движение одинаково работает на любом разрешении.',
            'Используйте встроенные позиции (слева, по центру, справа, за сценой) или сохраняйте свои пути.',
            'Выберите запуск диалога одновременно с движением или после его завершения.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Пусть персонаж войдёт с «За сценой слева» в «По центру» за 1200 мс перед началом реплики.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'Дизеринг, звук и печатная машинка',
      title: 'Лаборатория дизеринга, ретро-эффекты, звук и эффект печати',
      intro:
        'Придавайте изображениям выразительный ретро-характер без потери исходников и настраивайте звуковой ритм диалогов.',
      cards: [
        {
          id: 'dither-lab',
          title: 'Лаборатория визуальных эффектов и дизеринга',
          summary:
            'Применяйте алгоритмы Bayer, Floyd-Steinberg, Atkinson, halftone, палитры Game Boy/C64/ZX Spectrum и CRT-слои.',
          bullets: [
            'Используйте готовые пресеты под жанр или настраивайте собственную палитру до 16 цветов.',
            'Сравнивайте оригинал и результат в режиме «До / После» или с разделителем.',
            'Регулируйте размер пикселя, яркость, контраст, гамму, scanline и виньетку.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Для мрачной истории попробуйте пресет «Ужасы: 1-Bit кошмар» или «Atkinson» с мягкой виньеткой.',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: 'Недеструктивное редактирование и область применения',
          summary:
            'Исходные файлы в медиа-пуле никогда не перезаписываются; эффекты применяются обратимо и могут распространяться массово.',
          bullets: [
            'Применяйте эффект только к текущему элементу, ко всем использованиям изображения, ко всем фонам или ко всем персонажам.',
            'В любой момент нажмите «Сбросить», чтобы вернуться к чистому оригиналу.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Настройте единую палитру на одном фоне и примените её ко всем сценам одной кнопкой.',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Звук печатной машинки Web Audio и ритм сцен',
          summary:
            'Синтезированные звуки клавиш (печатная машинка, мягкая клавиатура, 8-битное ретро) работают без внешних аудиофайлов.',
          bullets: [
            'Настраивайте глобальную скорость печати или переопределяйте её для отдельной сцены.',
            'Естественные паузы автоматически добавляются на знаках препинания (., !, ?).',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Используйте медленный темп с классической печатной машинкой в напряжённой сцене и быструю мягкую клавиатуру в диалогах комедии.',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'Музыка сцен, непрерывность и баланс громкости',
          summary:
            'В каждой сцене можно продолжить предыдущую музыку, выключить звук или запустить собственный трек.',
          bullets: [
            'Поддерживаются MP3, OGG, M4A и WAV без перекодирования.',
            'Проверяйте воспроизведение, повтор и кнопку отключения звука прямо в предпросмотре.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Задайте тревожную тему в ключевой сцене и режим «Отключить музыку» перед неожиданной развязкой.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: 'Языки, интро и экспорт',
      title: 'Многоязычность, интро, сохранение и экспорт (.HTML / .ZIP)',
      intro:
        'Переводите сцены на несколько языков, добавляйте собственное интро, храните резервные копии и экспортируйте готовую игру.',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'Языки сцен, язык интерфейса и темы студии',
          summary:
            'Добавляйте дополнительные языки к диалогам, заголовкам меню и вариантам выбора; пустые поля безопасно берут текст основного языка.',
          bullets: [
            'Выбирайте язык интерфейса и тему оформления в окне «Настройки».',
            'Поддерживаются пастельные и классические темы студии.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Добавьте английский или русский перевод сцен и выберите компактный переключатель языков для игрока.',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: 'Интро разработчика (фото / GIF) и длительность',
          summary:
            'Добавьте необязательную заставку перед главным меню из пула медиа или загрузите новый файл.',
          bullets: [
            'Поддерживаются PNG, JPG, WebP и анимированные GIF.',
            'Игрок может пропустить интро кликом или клавишей Esc.',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Загрузите логотип студии в формате 16:9 и установите длительность показа 2,5 секунды.',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'Автосохранение IndexedDB и резервные копии .talebound.zip',
          summary:
            'Каждое изменение автоматически сохраняется в браузере и может быть выгружено в портативный архив.',
          bullets: [
            'Тема, сцены, профиль «О проекте» и медиафайлы сохраняются после перезагрузки.',
            'Используйте «Экспорт (.zip)» в шапке для резервного копирования проекта и медиа.',
            'Восстанавливайте проект в любом браузере через «Импорт».',
          ],
          exampleLabel: 'Практический пример',
          exampleText:
            'Перед крупной переработкой сюжета сохраните резервный архив .talebound.zip с датой.',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: 'Целевой размер ~150 МБ, экспорт .HTML / .ZIP и публикация',
          summary:
            'На шаге 5 соберите автономный HTML-файл или ZIP-архив с папкой assets/ для публикации.',
          bullets: [
            'Один файл (.html): ресурсы встроены в Base64, запускается двойным кликом без интернета.',
            'ZIP-пакет (.zip): index.html + папка assets/ в исходном качестве — оптимально для крупных проектов.',
            'При желании включите полностью офлайн-режим без внешних шрифтов.',
          ],
          exampleLabel: 'Совет для GitHub Pages / itch.io',
          exampleText:
            'Распакуйте ZIP-пакет и загрузите index.html вместе с папкой assets/ на GitHub Pages или itch.io.',
          targetStep: 5,
        },
      ],
    },
  ],
  az: [
    {
      id: 'quickstart',
      number: '01',
      shortTitle: 'Sürətli Başlanğıc və Əsas Menyu',
      title: 'Sürətli Başlanğıc və Əsas Menyu Dizaynı',
      intro:
        'Bir neçə dəqiqəyə oyununuzun atmosferini seçin, başlıq ekranını quraşdırın və sağdakı canlı ön baxışda dərhal sınayın.',
      cards: [
        {
          id: 'genre-templates',
          title: 'Janr və Mövzu Şablonunun Seçimi',
          summary:
            'Addım 1-də Qorxu, Komediya, Dram və ya Elmi Fantastika şablonlarından birini seçərək rəng palitrası, şrift və dialoq qutusu üslubunu bir kliklə başladın.',
          bullets: [
            'Hər janr arxa fon, çərçivə, mətn və vurğu rəngi üçün uyğunlaşdırılmış başlanğıc palitrası təqdim edir.',
            'Qutu kənarlıq üslubunu (piksel pilləli, qoşa çərçivə, nazik düz xətt, yumru künclü, sadə) və qeyri-şəffaflığı istədiyiniz kimi tənzimləyin.',
            'Sağdakı Canlı Ön Baxış > Mövzu vərəqində nümunə dialoqu və seçimləri dərhal yoxlayın.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Psixoloji sirr oyunu üçün "Dram" şablonunu seçib qutu qeyri-şəffaflığını 88%-ə, şrifti isə ədəbi serif üslubuna gətirərək rahat oxu ritmi yarada bilərsiniz.',
          targetStep: 1,
        },
        {
          id: 'menu-layout',
          title: 'Başlıq, Alt Başlıq və Şaquli İyerarxik Menyu',
          summary:
            'Addım 2-də oyunun adını, alt başlığını, menyu arxa fonunu və musiqisini təyin edin. Əsas menyu düymələri həmişə oxunaqlı şaquli sütun şəklində düzülür.',
          bullets: [
            'Oyuna Başla (saxlanılmış oyun varsa Davam Et), Parametrlər və Müəlliflər düymələri daima alt-alta iyerarxik şəkildə yerləşir.',
            'Düymə qrupunu səhnə üzərində Sol, Mərkəz və ya Sağ mövqelərə düzləndirə bilərsiniz.',
            'Parametrlər və Müəlliflər alt ekranlarını açıb-bağlaya, Müəlliflər bölməsinə yaradıcı, təsvir/səs və təşəkkür qeydlərinizi yaza bilərsiniz.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Arxa fon şəklinizin sağ tərəfində əsas personaj dayanıbsa, düymə düzləndirməsini "Sol" seçərək başlıq və düymələri boş sahəyə yerləşdirin.',
          targetStep: 2,
        },
        {
          id: 'button-borders-resume',
          title: 'Düymə Kənarlıqları, Oyun Yaddaşı və Canlı Ön Baxış',
          summary:
            'Menyu düymələrinin kənarlıq üslubunu, qalınlığını, künc radiusunu və normal/hover rənglərini dünyanızın ruhuna uyğun quraşdırın.',
          bullets: [
            'Piksel pilləli, kəskin xətt, yumru künclü və ya kənarlıqsız üslublar arasında keçid edin.',
            'Oynatıcıda və ixrac edilən oyunlarda oyunçu irəliləyişi avtomatik saxlanılır; əsas menyuda "Davam Et" ilə qaldığı səhnəyə qayıdır.',
            'Sağdakı Canlı Ön Baxış > Əsas Menyu vərəqindən musiqini, Parametrlər və Müəlliflər ekranlarını redaktordan çıxmadan sınayın.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Elmi Fantastika layihəsində 1px kəskin xətli kənarlıq, tünd yarı-şəffaf fon və parlaq firuzəyi hover rəngi ilə aydın terminal menyusu əldə edin.',
          targetStep: 2,
        },
      ],
    },
    {
      id: 'media-scenes',
      number: '02',
      shortTitle: 'Media, Sürüklə-Burax və Səhnələr',
      title: 'Media və Qovluqlar, Sürüklə-Burax və Düyün / Alt Səhnə Redaktoru',
      intro:
        'Bütün şəkil və səs fayllarınızı təkrarlanmayan media bazasında nizamlayın, sürüklə-buraxla səhnələrə bağlayın və şaxələnən hekayə axınları qurun.',
      cards: [
        {
          id: 'media-folders-assetid',
          title: 'Media və Qovluqlar Pəncərəsi və Tək assetId Bazası',
          summary:
            'Yuxarı addım panelindəki "Media və Qovluqlar" düyməsi ilə virtual qovluq strukturunu açın; fayllarınızı nizamlayarkən yaddaşa qənaət edin.',
          bullets: [
            'Standart backgrounds/, characters/, audio/, misc/ qovluqlarına əlavə olaraq öz xüsusi qovluqlarınızı yarada bilərsiniz.',
            'Faylları qovluqlar arasında köçürə, növə və ya ada görə süzgəcdən keçirə bilərsiniz.',
            'Eyni şəkil və ya səs faylı bir neçə səhnədə istifadə olunsa belə, SHA-256 xülasəsi ilə tək assetId altında yalnız bir dəfə saxlanılır.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Fəsil 1 və Fəsil 2 üçün "backgrounds/fesil-1" qovluğu yaradıb ortaq dəhliz şəklini bura köçürün; hər iki səhnə eyni assetId-yə bağlanır və paket böyümür.',
          targetStep: 3,
        },
        {
          id: 'drag-and-drop',
          title: 'Sürüklə və Burax (Drag & Drop) ilə Sürətli Təyin',
          summary:
            'Media pəncərəsindən və ya kompüterinizdəki qovluqdan fayl sürükləyərək birbaşa səhnə, personaj və ya menyu sahələrinə buraxın.',
          bullets: [
            'Bir şəkli sağdakı Canlı Ön Baxış səhnəsinə buraxaraq aktiv səhnənin arxa fonunu dərhal dəyişin.',
            'Personaj kartındakı sprayt sahəsinə şəkil buraxaraq görünüş təyin edin; piksel art üçün "Piksel Art: Kəskin Kənar" seçimini aktivləşdirin.',
            'Düyün Qrafiki görünüşündə şəkilləri birbaşa müvafiq səhnə düyününün üzərinə sürükləyib arxa fon təyin edə bilərsiniz.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Media və Qovluqlar pəncərəsini açıq saxlayıb "characters/" qovluğundakı Elena PNG faylını birbaşa səhnədəki Elena personaj qutusuna sürükləyin.',
          targetStep: 3,
        },
        {
          id: 'node-child-editor',
          title: 'Düyün Qrafiki və Alt Səhnə İyerarxiyası',
          summary:
            'Addım 3-də "Siyahı" görünüşündən "Düyün Qrafiki"nə keçərək hekayə şaxələnmələrini vizual şəkildə qurun.',
          bullets: [
            'Hər səhnəyə "Seçim / Budaq Əlavə Et" ilə oyunçu qərarları daxil edin və hədəf səhnəni seçin və ya bir kliklə yeni Alt Səhnə yaradın.',
            'Seçimi olmayan səhnələrdə "Növbəti Səhnə" sahəsi ilə xətti axını qoruya, yaxud hekayəni sonlandıra bilərsiniz.',
            '"Düyünləri Düz" düyməsi səhnə ağacını avtomatik şəkildə səliqəyə salır.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            '"Stansiya Qapısı" səhnəsinə "Qapını Döy" və "Pəncərədən Bax" adlı iki seçim əlavə edin; hər biri üçün "Yeni Alt Səhnə Yarat" düyməsini basıb iki fərqli son hazırlayın.',
          targetStep: 3,
        },
        {
          id: 'motion-locations',
          title: 'Faiz Əsaslı A → B Hərəkət və Fayl Sistemi Mövqe Yolları',
          summary:
            'Personajın giriş-çıxışlarını ekran ölçüsündən asılı olmayan faiz (X%, Y%) koordinatları və hazır/xüsusi mövqe yolları ilə müəyyənləşdirin.',
          bullets: [
            '"A Nöqtəsini Seç" və "B Nöqtəsini Seç" düymələri ilə birbaşa səhnəyə klikləyin və ya markerləri sürükləyin.',
            'Mövqe Yolları bölməsindən daxili mövqeləri (məs. sahne-sol, sahne-orta) və ya öz yaratdığınız "movqeler/qapi-onu" kimi yolları seçin.',
            'Müddəti (ms), zamanlamanı (səhnə ilə birlikdə və ya hərəkət bitəndə dialoq) və üfüqi əks etdirməni (Avtomatik/Normal/Tərs) tənzimləyin.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Başlanğıc mövqeyini "Səhnədən kənar (Sol)" (-10%, 58%), bitiş mövqeyini "Mərkəz" (50%, 58%) edib "Hərəkət bitəndə mətn/dialoq başlasın" rejimini seçin.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'dither-audio',
      number: '03',
      shortTitle: 'Dither, Səs və Yazı Makinası',
      title: 'Dither və Retro Vizual Effekt Studiyası, Səs və Yazı Makinası',
      intro:
        'Orijinal şəkillərinizi qoruyaraq atmosferik retro/piksel teksturalar tətbiq edin və Web Audio əsaslı yazı makinası səsi ilə səhnə musiqilərini balanslaşdırın.',
      cards: [
        {
          id: 'dither-lab',
          title: 'Dither və Retro Vizual Effekt Studiyası',
          summary:
            'Əsas menyu və səhnə redaktoru daxilindəki Dither Studiyası ilə real vaxtda rəng azaldılması, dithering və CRT teksturaları əlavə edin.',
          bullets: [
            'Ordered Matrix (Bayer 2×2–16×16, Mavi Küy) və ya Error Diffusion (Floyd-Steinberg, Atkinson, Stucki, Sierra) alqoritmlərindən birini seçin.',
            'Game Boy, CGA, C64, NES, PICO-8, Mac 1-Bit, Sepiya Noir kimi palitraları və janr önayarlarını sınayın.',
            '"Basılı Saxla: Əvvəl / Sonra" və "Bölünmüş Müqayisə" alətləri ilə orijinal şəkillə fərqi dərhal müqayisə edin.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Qorxu səhnəsində "Atkinson" alqoritmi + "Qorxu: Qan və Kül" palitrası + yüngül vinyet istifadə edib bölünmüş xətti sürüşdürərək detal itkisini yoxlayın.',
          targetStep: 3,
        },
        {
          id: 'non-destructive-scope',
          title: 'Qeyri-destruktiv Redaktə və Əhatə Nəzarəti',
          summary:
            'Tətbiq olunan bütün dither/effekt parametrləri orijinal fayla toxunmadan qat məlumatı kimi saxlanılır və istənilən vaxt sıfırlana bilər.',
          bullets: [
            'Standart parametrlər yalnız seçilmiş arxa fona və ya personaja tətbiq olunur.',
            '"Bu Şəklin Bütün İstifadələrinə Tətbiq Et", "Bütün Arxa Fonlara Tətbiq Et" və ya "Bütün Personajlara Tətbiq Et" düymələri ilə bütövlük qoruyun.',
            'Şəkillərinizin şəffaflıq (alpha) kanalı saxlanılır; personaj spraytlarında "Alpha Cutout" və "Piksel Ölçüsü" ilə kənarları təmizləyə bilərsiniz.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Bir personajın görünüşünü "Klassik 4 rəng" etdikdən sonra "Bütün Personajlara Tətbiq Et" düyməsinə basaraq bütün heyəti eyni vizual dilə gətirin.',
          targetStep: 2,
        },
        {
          id: 'typewriter-web-audio',
          title: 'Web Audio Yazı Makinası Səsi və Səhnə Ritmi',
          summary:
            'Xarici səs faylı tələb etməyən sintetik Web Audio yazı makinası səsləri ilə dialoq axınına toxunuş ritmi qazandırın.',
          bullets: [
            'Addım 1-də ümumi yazı makinası səsini (Səssiz, Klassik Yazı Makinası, Yumşaq Klaviatura, Retro 8-Bit) və sürətini (10–120 ms) seçin.',
            'Addım 3-də konkret bir səhnə üçün "Bu Səhnəyə Xüsusi" sürət/səs təyin edərək pıçıltı və ya gərgin anları yavaşladın.',
            'Canlı Ön Baxışda "Yazı Makinasını Başlat" düyməsi ilə səsi və sürəti dərhal dinləyin.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Ümumi layihədə "Yumşaq Klaviatura · 28 ms" istifadə edib yalnız teleqraf və ya kompüter ekranı səhnəsində "Retro 8-Bit · 18 ms" seçin.',
          targetStep: 1,
        },
        {
          id: 'music-balance',
          title: 'Səhnə Musiqiləri, Ardıcıllıq və Səs Balansı',
          summary:
            'Səhnə keçidlərində musiqinin kəsilməməsi üçün üçlü musiqi rejimindən istifadə edin və səs formatlarını optimallaşdırın.',
          bullets: [
            'Əvvəlki Musiqi Davam Etsin: Menyudan və ya əvvəlki səhnədən gələn musiqini fasiləsiz davam etdirir.',
            'Musiqini Səssizləşdir: Gərgin və ya sakit anlarda arxa fon musiqisini səlis dayandırır.',
            'Xüsusi Səs Seç / Yüklə: Səhnəyə xüsusi musiqi/mühit səsi əlavə edir; böyük sıxışdırılmamış WAV əvəzinə MP3 və ya OGG yaddaş baxımından daha sərfəlidir.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Səhnə 1-ə yağış səsi (MP3/OGG) təyin edin, Səhnə 2 və 3-də "Əvvəlki Musiqi Davam Etsin" saxlayın, qapının açıldığı Səhnə 4-də "Musiqini Səssizləşdir" seçin.',
          targetStep: 3,
        },
      ],
    },
    {
      id: 'i18n-export',
      number: '04',
      shortTitle: 'Çoxdilli Dəstək, İntro və İxrac',
      title: 'Çoxdilli Dəstək, İntro, Yaddaş və İxrac (.talebound.zip / .HTML / .ZIP)',
      intro:
        'Oyununuzu və redaktorunuzu birdən çox dildə hazırlayın, tərtibatçı intronuzu əlavə edin və bir kliklə oflayn oynanılan paketlərə çevirin.',
      cards: [
        {
          id: 'multi-lang-settings',
          title: 'Səhnə Çoxdilli Dəstəyi, Sistem Dili və Pastel Mövzular',
          summary:
            'Həm redaktor interfeysini, həm də oyununuzdakı səhnə dialoqlarını çoxdilli şəkildə idarə edin.',
          bullets: [
            'Səhnə Redaktorunda "Yeni Dil Əlavə Et" ilə oyun içi əlavə dillər (EN, ES, FR, RU və s.) yaradın və yan-yana düymə və ya açılan menyu seçicisi qurun; tərcüməsi boş səhnələr əsas dilə düşür.',
            'Üst paneldəki Parametrlər menyusundan redaktor interfeys dilini seçə bilərsiniz; manual seçiminiz yaddaşda saxlanılır.',
            'Parametrlərdən 5 pastel mövzu (Ghibli Meadow, Sakura Breeze, Moonlit Lavender, Sunlit Apricot, Seafoam Harbor) və ya 3 klassik mövzudan birini seçin.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Əsas dili Azərbaycan dili seçdikdən sonra "en" dilini əlavə edib oyunçu üslubunu "Açılan Menyu" edin; tərcüməsi hələ bitməyən səhnələr boş qalsa da oyun xətasız işləyir.',
          targetStep: 3,
        },
        {
          id: 'dev-intro-setup',
          title: 'Tərtibatçı Şəkli / GIF İntrosu və Müddət Ayarı',
          summary:
            'Oyununuz başlayanda Əsas Menyudan dərhal əvvəl öz studiya loqonuzu, təsvirinizi və ya animasiyalı GIF faylınızı göstərə bilərsiniz.',
          bullets: [
            'Addım 2 > Tərtibatçı Şəkli / GIF İntrosu bölməsindən PNG, JPG, GIF və ya WebP faylınızı yükləyin, yaxud bazadan seçin.',
            'Göstərmə müddətini saniyə ilə təyin edin (məs. 2.5 və ya 3 saniyə).',
            'İntro təsviri həm redaktordakı Tam Oyun Oynatıcısında, həm də ixrac edilmiş .html / .zip oyunlarında avtomatik göstərilir.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            '1280×720 ölçülü şəffaf və ya tünd fonlu studiya emblemi (GIF/PNG) yükləyib müddətini 2.5 san təyin edin.',
          targetStep: 2,
        },
        {
          id: 'idb-json-backup',
          title: 'IndexedDB Avtomatik Yaddaş və .talebound.zip Ehtiyatı',
          summary:
            'TaleBound etdiyiniz hər dəyişikliyi brauzerinizin yerli IndexedDB verilənlər bazasında dərhal yadda saxlayır.',
          bullets: [
            'Səhifəni yeniləsəniz belə mövzu, menyu, səhnələr, Haqqında profili və bütün media faylları qaldığınız yerdən bərpa olunur.',
            'Başqa cihaza keçmək və ya versiya arxivi saxlamaq üçün üst paneldəki "İxrac et (.zip)" ilə bütün layihəni + medianı tək paketdə saxlayın.',
            'Daha sonra "İdxal et" ilə bu ehtiyat faylını saniyələr içində geri yükləyin.',
          ],
          exampleLabel: 'Praktik Nümunə',
          exampleText:
            'Böyük bir fəsil əlavə etməzdən əvvəl "İxrac et (.zip)" ilə tarixli bir ehtiyat çıxarın (məs. oyunum-v1.talebound.zip); brauzer keşini təmizləsəniz belə layihəniz təhlükəsiz qalır.',
          targetStep: 4,
        },
        {
          id: 'export-html-zip',
          title: '~150 MB Hədəf Ölçü, .HTML / .ZIP İxrac və Yayımlama',
          summary:
            'Addım 5-də layihənizi tək fayl HTML və ya media qovluqlu ZIP paketi kimi ixrac edin.',
          bullets: [
            'Tək Fayl .HTML: Bütün media resursları təkrarlanmadan Base64 kimi daxil edilir. İki dəfə klikləyib internet olmadan birbaşa oynanılır; kiçik/orta layihələr üçün idealdır.',
            'HTML + Media Qovluğu (.ZIP): Şəkillər və səslər orijinal keyfiyyətində assets/ qovluğuna qoyulur (Base64 şişməsi olmur). Böyük layihələr üçün tövsiyə olunur.',
            'Sürətli yüklənmə üçün ümumi paket ölçüsünü ~150 MB altında saxlamaq tövsiyə edilir. .ZIP məzmununu GitHub Pages və ya itch.io-ya yükləyərək dərhal yayımlaya bilərsiniz.',
          ],
          exampleLabel: 'GitHub Pages / itch.io Məsləhəti',
          exampleText:
            '.ZIP paketini açdıqda çıxan index.html və assets/ qovluğunu GitHub deponuzun kökünə və ya itch.io HTML5 yükləmə sahəsinə yerləşdirmək kifayətdir.',
          targetStep: 5,
        },
      ],
    },
  ],
};


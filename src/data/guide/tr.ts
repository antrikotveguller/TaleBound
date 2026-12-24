import type {GuideSection} from './types';

export const GUIDE_SECTIONS_TR: GuideSection[] = [
  {
    id: 'about',
    number: '01',
    shortTitle: 'Hakkında',
    title: 'TaleBound Hakkında',
    intro:
      'TaleBound, kod yazmadan tarayıcı üzerinde çalışan etkileşimli görsel romanlar ve dallanan hikâyeler oluşturmak için tasarlanmış yerel öncelikli (local-first) bir yapım stüdyosudur.',
    diagram: 'workflow',
    diagramCaption: 'TaleBound 5 adımlı üretim akışı: görsel tasarım, ana menü, sahne editörü, özet ve dışa aktarma.',
    cards: [
      {
        id: 'about-what',
        title: 'TaleBound Nedir ve Ne Amaçla Geliştirilmiştir?',
        summary:
          'Hikâye anlatıcılarının, indie geliştiricilerin ve sanatçıların fikirden oynanabilir web oyununa hızlıca geçmesini sağlar.',
        paragraphs: [
          'Görsel roman (visual novel); arka plan görselleri, karakter çizimleri, diyalog kutusu, müzik ve oyuncu seçimleriyle ilerleyen etkileşimli hikâye türüdür.',
          'TaleBound tüm düzenleme sürecini tarayıcınızda yürütür: sunucuya dosya yüklemeniz veya hesap açmanız gerekmez. Proje verileriniz ve medya dosyalarınız yalnızca kendi tarayıcınızdaki IndexedDB deposunda saklanır.',
        ],
        bullets: [
          'Kimler kullanabilir: Yazarlar, illüstratörler, öğrenciler, game jam ekipleri ve solo geliştiriciler.',
          'Hangi türler üretilebilir: Gizem, korku, bilim kurgu, dram, komedi, etkileşimli eğitim senaryoları ve kısa portföy hikâyeleri.',
          'Bulut hesabı veya ortak çalışma sunucusu içermez; yedekleme .talebound.zip paketleriyle manuel yapılır.',
        ],
      },
      {
        id: 'about-core-features',
        title: 'Temel Özellikler ve Çalışma Mantığı',
        summary:
          'Stüdyoda gerçekten çalışan tüm ana araçlar beş sihirbaz adımı etrafında toplanmıştır.',
        bullets: [
          '1. Görsel Tasarım: Çözünürlük ve en-boy oranı (tek merkez), yazı tipi, diyalog kutusu kenarlığı/saydamlığı, uygulama içi renk seçici, daktilo sesi ve hızı.',
          '2. Ana Menü: Oyun başlığı, arka plan, müzik, giriş splash görseli, düğme stilleri, alt ekranlar ve görsel X/Y/Z yerleşim editörü.',
          '3. Sahne Editörü: Sahne oluşturma, diyalog ve konuşmacı, çoklu dil çevirileri, A→B karakter hareketi ve 15 algoritmalı Dither Lab.',
          '4. Özet ve Durum: Proje bütünlüğü, sahne sayısı ve medya havuzu kontrolü.',
          '5. Önizleme & Export: Tam ekran oyun testi, Tek HTML, ZIP Paketi ve PWA Paketi dışa aktarma.',
        ],
        callouts: [
          {
            tone: 'info',
            title: 'Kapsam Notu',
            text: 'TaleBound şu anda yalnızca Tek HTML, ZIP Paketi ve PWA Paketi üretir. Ayrı bir "CDN tabanlı HTML" dışa aktarma modu, yerleşik bulut senkronizasyonu veya ana menüde ayrı bir "Oda" harita editörü bulunmaz.',
          },
        ],
      },
    ],
  },
  {
    id: 'getting-started',
    number: '02',
    shortTitle: 'İlk Başlangıç',
    title: 'İlk Başlangıç',
    intro:
      'Stüdyo arayüzünü tanıyın, yeni bir proje başlatın ve güvenli yedekleme alışkanlığı edinin.',
    targetStep: 1,
    cards: [
      {
        id: 'gs-workspace',
        title: 'Çalışma Alanları ve Üst Çubuk',
        summary:
          'Üst çubuktan proje işlemlerine, rehbere, uygulama kimliğine (PWA), arayüz diline ve temaya erişebilirsiniz.',
        bullets: [
          'Adım gezinti çubuğu: 1’den 5’e kadar tüm aşamalar arasında veri kaybetmeden geçiş yapabilirsiniz.',
          'Canlı Önizleme paneli: Yaptığınız tasarım ve sahne değişikliklerini anında gösterir; çözünürlük etiketi salt okunurdur.',
          'Üst menü işlemleri: .talebound.zip / .json proje dışa/içe aktarma, Yeni Proje başlatma ve Tam Ekran modu.',
        ],
      },
      {
        id: 'gs-first-project',
        title: 'İlk Projenizi Başlatma Adımları',
        summary:
          'Boş projeden oynanabilir ilk sahneye en kısa yoldan ulaşmak için bu sırayı izleyin.',
        steps: [
          'Adım 1 (Görsel Tasarım): Önce oyun çözünürlüğünü (varsayılan 1280×720, 16:9) seçin; ardından yazı tipi, renkler ve daktilo efektini belirleyin.',
          'Adım 2 (Ana Menü): Oyun başlığını, alt başlığı, arka plan görselini ve isteğe bağlı menü müziğini ekleyin.',
          'Adım 3 (Sahne Editörü): İlk sahneyi oluşturun, arka plan ve diyalog yazın; en az bir karakter veya seçim ekleyip bağlantıyı kurun.',
          'Adım 4 (Özet ve Durum): Eksik medya veya kırık bağlantı uyarısı olup olmadığını gözden geçirin.',
          'Adım 5 (Önizleme & Export): Oyunu baştan sona test edin ve uygun paketi indirin.',
        ],
        callouts: [
          {
            tone: 'tip',
            title: 'Otomatik Kayıt & Yedek',
            text: 'TaleBound değişikliklerinizi otomatik olarak IndexedDB’ye kaydeder. Büyük değişikliklerden önce üst menüden .talebound.zip yedeği indirmeniz önerilir.',
          },
        ],
      },
      {
        id: 'gs-reopen',
        title: 'Projeyi Kaydetme ve Yeniden Açma',
        summary:
          'Tarayıcı geçmişi/verileri temizlendiğinde projeyi kaybetmemek için dışa aktarılan proje paketini saklayın.',
        bullets: [
          '.talebound.zip: Proje ayarlarını ve yüklediğiniz tüm görsel/ses dosyalarını tek pakette saklar.',
          '.json: Yalnızca proje yapısını içe/dışa aktarmak için kullanılabilir; medya dosyalarını içermez.',
          'Aynı projeyi iki sekmede birden açarsanız TaleBound sessiz veri ezmesini önlemek için eski sekmede otomatik kaydı kilitler.',
        ],
      },
    ],
  },
  {
    id: 'visual-design',
    number: '03',
    shortTitle: 'Görsel Tasarım',
    title: 'Görsel Tasarım ve Tema Ayarları',
    intro:
      'Adım 1 (Görsel Tasarım), oyununuzun çözünürlüğünü, en-boy oranını, tipografisini, diyalog kutusu stilini, renklerini ve daktilo hissini belirlediğiniz tek merkezdir.',
    targetStep: 1,
    cards: [
      {
        id: 'vd-resolution',
        title: 'Oyun Çözünürlüğü ve En-Boy Oranı (Tek Merkez)',
        summary:
          'Çözünürlük ve en-boy oranı yalnızca 1. Görsel Tasarım adımında değiştirilir; Önizleme, Ana Menü ve tüm Export çıktıları bu tek ayarı okur.',
        bullets: [
          '1280 × 720 (16:9) — Varsayılan yatay masaüstü ve web oranı.',
          '1600 × 900 (16:9) — Yüksek netlikli yatay sahne.',
          '1920 × 1080 (16:9) — Full HD yatay düzen.',
          '1080 × 1920 (9:16) — Dikey mobil / kısa hikâye formatı.',
          '1024 × 768 (4:3) — Klasik retro / kareye yakın görünüm.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Ana Menü ve Önizleme & Export ekranlarında görünen çözünürlük rozeti yalnızca bilgi amaçlıdır; ikinci bir ayar kaynağı yoktur. Ayrıca eski hazır tür şablonu kartları (Korku/Komedi/Dram vb.) kaldırılmıştır; kendi tasarımınızı doğrudan düzenlersiniz.',
          },
        ],
      },
      {
        id: 'vd-typography-box',
        title: 'Yazı Tipi, Diyalog Kutusu ve Opaklık',
        summary:
          'Hikâyenizin okunabilirliğini ve atmosferini 11 yazı tipi ve 5 kenarlık stiliyle şekillendirin.',
        bullets: [
          'Yazı tipleri: Pixelify Sans (varsayılan), Silkscreen, Courier Prime, Cormorant Garamond, Lora, Bricolage Grotesque, Nunito, Plus Jakarta Sans, JetBrains Mono, Chakra Petch ve Noto Sans.',
          'Kenarlık stilleri: Pixel Stepped, Double Frame, Thin Solid, Rounded Soft ve Minimal Flat.',
          'Diyalog kutusu saydamlığı kaydırıcıyla ayarlanır; arka plan görselinin görünürlüğünü kontrasttan ödün vermeden dengeleyin.',
        ],
      },
      {
        id: 'vd-color-picker',
        title: 'Özel Uygulama İçi Renk Seçici',
        summary:
          'Tüm renk alanları işletim sistemi penceresi yerine TaleBound’ın karanlık temalı özel renk seçicisini açar.',
        bullets: [
          'HEX, RGB ve HSL değerlerini doğrudan görüntüleyebilir veya elle düzenleyebilirsiniz.',
          'Renk tonu, doygunluk ve parlaklık kontrolleri ile hazır renk paletleri tek pencerede sunulur.',
          'Önceki ve yeni renk yan yana karşılaştırılır; Uygula demeden mevcut renk kaybolmaz, İptal ile geri dönülür.',
          'Telefon, tablet ve masaüstü ekranlarına tam uyumludur; klavye ve dokunmatik kullanım desteklenir.',
        ],
      },
      {
        id: 'vd-typewriter',
        title: 'Daktilo Sesi ve Yazı Animasyonu Hızı',
        summary:
          'Metnin ekrana dökülme hızını ve tuş sesini belirleyip anında test edin.',
        bullets: [
          'Ses seçenekleri: Kapalı (none), Klasik Daktilo (classic-typewriter), Yumuşak Klavye (soft-keyboard) ve Retro 8-Bit (retro-8bit).',
          'Hız ön ayarları: Yavaş (60 ms), Orta (34 ms), Hızlı (16 ms) + ince ms kaydırıcısı.',
          'İsterseniz belirli sahnelerde Adım 3 üzerinden sahneye özel daktilo ayarı tanımlayabilirsiniz.',
        ],
      },
    ],
  },
  {
    id: 'main-menu',
    number: '04',
    shortTitle: 'Ana Menü',
    title: 'Ana Menü Tasarımı',
    intro:
      'Adım 2’de oyuncuların oyunu açtığında göreceği başlık ekranını, arka planı, müziği, düğmeleri ve öğelerin X/Y/Z konumlarını tasarlayın.',
    targetStep: 2,
    diagram: 'coords',
    diagramCaption: 'Ana Menü Yerleşim Editörü: 9 çapa noktası, X/Y koordinatları (% / px / center) ve Z katman sırası (-100 … +100).',
    cards: [
      {
        id: 'mm-identity',
        title: 'Başlık, Arka Plan, Müzik ve Giriş (Splash)',
        summary:
          'Oyunun ilk izlenimini belirleyen görsel ve işitsel öğeleri yapılandırın.',
        bullets: [
          'Oyun başlığı ve alt başlığı: Seçtiğiniz hedef oyun diline göre otomatik veya özel çeviriyle görünür.',
          'Arka plan görseli: Havuzdan sürükle-bırak veya yükleme; Dither Lab ile retro efekt verilebilir.',
          'Menü müziği: Oyuncu ilk etkileşimi yaptığında tarayıcı ses politikasına uygun şekilde çalmaya başlar.',
          'Geliştirici giriş (Intro) görseli: Ana menüden önce gösterilen kısa açılış görseli ve süresi.',
        ],
      },
      {
        id: 'mm-buttons',
        title: 'Menü Seçenekleri ve Düğme Görünümü',
        summary:
          'Oyuncuların göreceği eylem düğmelerini ve alt ekran metinlerini özelleştirin.',
        bullets: [
          'Yerleşik düğmeler: Oyna (Play), Devam Et, Yeni Oyun, Yükle, Kaydet, Galeri, Ayarlar, Hakkında/Künye ve Çıkış.',
          'Düğme metni, hizalama (sol/orta/sağ), kenarlık kalınlığı/yarıçapı/stili ve renkleri özel renk seçiciyle ayarlanır.',
          'Künye (Credits/About) başlıkları, yapımcı, medya kaynakları ve teşekkür metinleri doğrudan buradan girilir.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Ana menüde ayrı bir "Oda" (room/mekân gezinme) düzenleyicisi yoktur. Karakterlerin sahnede konumlandığı yerleşik/özel sahne konumları (Stage Locations) Adım 3 Sahne Editörü içindedir.',
          },
        ],
      },
      {
        id: 'mm-layout-editor',
        title: 'Görsel Yerleşim Editörü: X/Y/Z, Çapa, Cetvel ve Hizalama',
        summary:
          'Özel düzeni açtığınızda tüm menü öğelerini tuval üzerinde sürükleyerek veya sayısal koordinatlarla konumlandırın.',
        bullets: [
          'Çapa (Anchor): 9 noktadan biri (top-left … center … bottom-right) öğenin referans kenarını belirler.',
          'Koordinat birimi: % (yüzde), px (piksel) veya center (merkez ofsetli).',
          'Z Katman Sırası: -100 ile +100 arası; yüksek Z değeri öğeyi diğerlerinin önüne getirir.',
          'Cetvel, ızgara ve kılavuz çizgileri: 8 / 10 / 16 / 20 / 25 / 40 / 50 px adımlarıyla ızgaraya yapıştırma (snap-to-grid).',
          'Hizalama ve görünürlük: Çoklu seçimle kenara/merkeze hizalama, öğe kilitleme, gizleme, özel öğe ekleme ve 40 adımlı Geri Al / Yinele.',
          'Cihaz önizlemesi: Masaüstü, tablet ve telefon oranlarında çakışma kontrolü yapın.',
        ],
      },
    ],
  },
  {
    id: 'scene-editor',
    number: '05',
    shortTitle: 'Sahne Editörü',
    title: 'Sahne Editörü',
    intro:
      'Adım 3, hikâyenizin kalbidir: sahneler oluşturun, arka plan ve müzik bağlayın, karakterleri sahnede hareket ettirin ve diyalogları yazın.',
    targetStep: 3,
    cards: [
      {
        id: 'se-scenes',
        title: 'Sahne Oluşturma, Sıralama ve Çoklu Dil',
        summary:
          'Hikâye akışınızı doğrusal veya dallanan sahneler hâlinde yönetin.',
        bullets: [
          'Yeni sahne ekleme, kopyalama, yukarı/aşağı sıralama ve silme işlemleri tek tıkla yapılır.',
          'Alt sahne (Child Scene) oluşturma: Seçim üzerinden doğrudan bağlı yeni bir sahne açarak ağaç yapısını hızla kurabilirsiniz.',
          'Her sahnede konuşmacı adı, diyalog metni ve ek oyun dilleri için çeviri alanları bulunur.',
          'Dil değiştirici görünümü (buttons veya dropdown) çok dilli projelerde oyuncu ekranına yansır.',
        ],
      },
      {
        id: 'se-media-audio',
        title: 'Arka Plan, Müzik ve Dither Lab',
        summary:
          'Görsellere piksel/retro dokusu kazandırın ve sahne seslerini kontrol edin.',
        bullets: [
          'Arka plan: Havuzdan sürükle-bırak veya yeni dosya yükleme; piksel art işareti net ölçeklemeyi korur.',
          'Ses modu: Önceki sahnenin müziğini sürdür, yeni özel ses çal veya sessize al.',
          'Dither Lab: 15 algoritma (Ordered: Bayer 2×2–16×16, Clustered Dot, Blue Noise; Error Diffusion: Floyd-Steinberg, Atkinson, JJN, Stucki, Sierra, Sierra Lite; Stylized: Scanline, Random Grain) ve 1-bit/Game Boy/CGA/C64 paletleri.',
        ],
      },
      {
        id: 'se-characters',
        title: 'Karakter Ekleme, Konum ve A→B Hareket Testi',
        summary:
          'Birden fazla karakter sprite’ını sahneye yerleştirip giriş/hareket animasyonlarını canlı test edin.',
        bullets: [
          'Yerleşik sahne konumları (Sol, Orta, Sağ, Ön Plan, Arka Plan, Sahne Dışı) veya kendi özel konumlarınız.',
          'A ve B noktası seçimi: Sahne üzerinden tıklayarak veya % koordinat girerek başlangıç ve hedef noktası tanımlayın.',
          'Zamanlama modu: Sahneyle birlikte (with-scene) veya diyalog başlamadan önce (before-dialogue).',
          'Yön/çevirme modu: Otomatik (auto), normal veya yatay ters çevrilmiş (flipped).',
          'Hareket Testi (Play/Stop) düğmesiyle A→B geçişini editörde hemen izleyin.',
        ],
      },
    ],
  },
  {
    id: 'branching',
    number: '06',
    shortTitle: 'Dallanma & Seçim',
    title: 'Hikâye Dallanması ve Seçimler',
    intro:
      'Seçimleri hedef sahnelere bağlayın, hikâye değişkenleriyle kararları hatırlayın ve koşullu seçenekler oluşturun.',
    targetStep: 3,
    diagram: 'branching',
    diagramCaption: 'Oyuncunun gördüğü seçenekler, boş metin ve değişken koşulu kontrolünden geçtikten sonra listelenir.',
    cards: [
      {
        id: 'br-choices',
        title: 'Seçim Ekleme ve Sahne Bağlantıları',
        summary:
          'Bir sahneden birden fazla yola ayrılmak için seçim kartlarını kullanın.',
        bullets: [
          'Her seçim metni bir hedef sahneye yönlendirilir; hedef seçilmezse dışa aktarma öncesi uyarı verilir.',
          'Alt Sahne Oluştur düğmesi, o seçime bağlı yeni bir sahneyi otomatik açıp bağlar.',
          'Metni boş olan veya koşulu sağlanmayan seçimler oyuncu ekranında asla gösterilmez.',
        ],
      },
      {
        id: 'br-variables',
        title: 'Hikâye Değişkenleri ve Koşullar',
        summary:
          'Basit bayraklar, puanlar veya ilişki sayaçlarıyla dinamik sahne dallanmaları kurun.',
        bullets: [
          'Değişken işlemleri (effects): set (ata), add (ekle/çıkar), toggle (mantıksal tersle) ve clear (temizle).',
          'Koşul operatörleri: truthy (doğru/doluysa), eq (eşit), neq (eşit değil), gt (>), gte (≥), lt (<), lte (≤).',
          'Hem sahne girişinde hem de belirli bir seçim tıklandığında değişken güncellenebilir.',
        ],
        exampleLabel: 'Örnek Akış',
        exampleText: 'Bir seçimde "anahtar_var" değişkenini set: true yapın; kilitli kapı sahnesinde "Kapıyı aç" seçimine condition: anahtar_var (truthy) ekleyin.',
        code: `effect:   { variable: "anahtar_var", op: "set", value: true }
condition:{ variable: "anahtar_var", operator: "truthy" }`,
      },
    ],
  },
  {
    id: 'media',
    number: '07',
    shortTitle: 'Medya Yönetimi',
    title: 'Medya ve Dosya Yönetimi',
    intro:
      'Görsel ve ses dosyalarınızın desteklenen formatlarını, boyut sınırlarını ve otomatik güvenlik/optimizasyon kurallarını öğrenin.',
    cards: [
      {
        id: 'md-formats',
        title: 'Desteklenen Formatlar ve Güvenlik',
        summary:
          'TaleBound yalnızca güvenli raster görselleri ve yaygın tarayıcı ses formatlarını kabul eder.',
        bullets: [
          'Görsel formatları: PNG, JPEG, WebP, GIF ve AVIF.',
          'Ses formatları: MP3, OGG, WAV, M4A, AAC, FLAC ve WebM.',
          'Güvenlik nedeniyle SVG, SVGZ, HTML, XHTML ve XML dosyaları reddedilir.',
          'Desteklenen görsellerde EXIF, GPS, XMP ve IPTC meta verileri yükleme sırasında temizlenir.',
        ],
      },
      {
        id: 'md-limits',
        title: 'Dosya Sınırları ve Optimizasyon',
        summary:
          'Proje performansını korumak ve dışa aktarma şişmesini önlemek için uygulanan gerçek limitler:',
        bullets: [
          'Tek görsel sınırı: en fazla 25 MB.',
          'Tek ses dosyası sınırı: en fazla 50 MB (3 MB üzeri WAV dosyalarında sıkıştırma uyarısı gösterilir).',
          'Proje başına maksimum medya kaydı: 1500 dosya.',
          'Tek HTML dışa aktarma uyarısı: ham medya toplamı 40 MB’ı geçtiğinde ZIP paketi önerilir.',
          'Şeffaflık ve piksel sanatı korunur: hareketli GIF’ler ve piksel art işaretli görseller yeniden boyutlandırılmaz.',
        ],
        callouts: [
          {
            tone: 'tip',
            text: 'Arka plan müzikleri için büyük WAV dosyaları yerine MP3 veya OGG kullanmak hem tarayıcı belleğini hem de indirme süresini önemli ölçüde azaltır.',
          },
        ],
      },
    ],
  },
  {
    id: 'save-system',
    number: '08',
    shortTitle: 'Kayıt Sistemi',
    title: 'Kayıt Sistemi (Stüdyo ve Oyuncu)',
    intro:
      'TaleBound iki ayrı kayıt katmanına sahiptir: stüdyodaki proje kayıtlarınız ve dışa aktarılan oyundaki oyuncu kayıt yuvaları.',
    diagram: 'save-slots',
    diagramCaption: 'Oyuncu kayıt mimarisi: oyun kimliğine özel IndexedDB içinde Slot 0 (otomatik) ve Slot 1–6 (manuel).',
    cards: [
      {
        id: 'sv-player',
        title: 'Oyuncu Kayıt Yuvaları ve Devam Et',
        summary:
          'Hem stüdyo içi oyun oynatıcıda hem de dışa aktarılan HTML/ZIP/PWA oyunlarda aynı kayıt motoru çalışır.',
        bullets: [
          '6 manuel kayıt yuvası (Slot 1–6) + 1 otomatik kayıt yuvası (Slot 0 / Auto-Save).',
          'Her kayıt aktif sahneyi, diyalog ilerlemesini, hikâye değişkenlerini ve zaman damgasını saklar.',
          'Oyuncu ana menüdeki Devam Et veya Yükle düğmesiyle kaldığı sahneden devam edebilir.',
          'Kayıtlar oyunun benzersiz anahtarına (gameKey) göre IndexedDB’de ayrılır; farklı oyunlar birbirinin kaydını ezmez.',
        ],
        callouts: [
          {
            tone: 'warning',
            text: 'Kayıtlar yerel tarayıcıda tutulur. Tarayıcı site verileri silinirse, gizli sekme kapatılırsa veya farklı cihaz/domain kullanılırsa eski kayıtlar görünmez.',
          },
        ],
      },
      {
        id: 'sv-studio',
        title: 'Stüdyo Proje Kaydı ve Çakışma Koruması',
        summary:
          'Düzenlediğiniz proje dosyaları otomatik kaydedilir ve birden çok sekmede güvenli biçimde korunur.',
        bullets: [
          'Her değişiklik tarayıcı IndexedDB’sine otomatik yazılır.',
          'Başka bir sekme projeyi güncellediğinde eski sekme bunu algılar ve otomatik kaydı kilitler (RevisionConflictError).',
          'Çalışmanızı farklı bir bilgisayara taşımak için üst menüden .talebound.zip yedeği indirin.',
        ],
      },
    ],
  },
  {
    id: 'preview-test',
    number: '09',
    shortTitle: 'Önizleme & Test',
    title: 'Önizleme ve Test Süreci',
    intro:
      'Dışa aktarmadan önce hikâyenizi hem sahne editöründe hem de tam oyun oynatıcıda baştan sona doğrulayın.',
    targetStep: 5,
    cards: [
      {
        id: 'pt-live',
        title: 'Canlı Sahne Önizlemesi ve Adım 4 Özeti',
        summary:
          'Tasarım değişikliklerini anında görün, ardından Adım 4’te tüm proje sağlığını tarayın.',
        bullets: [
          'Sağdaki canlı önizleme, renk, yazı tipi, kenarlık ve arka plan değişikliklerini anında yansıtır.',
          'Adım 4 (Özet ve Durum) sahne sayısını, medya havuzunu ve eksik/uyarılı bağlantıları özetler.',
          'Çözünürlük etiketi tüm önizleme alanlarında salt okunurdur ve Adım 1’deki ayarı gösterir.',
        ],
      },
      {
        id: 'pt-player',
        title: 'Tam Oyun Oynatıcı ve Dışa Aktarma Öncesi Kontrol',
        summary:
          'Adım 5’teki Oyun Oynatıcı, dışa aktarılan sürümle aynı sahne ve kayıt motorunu çalıştırır.',
        steps: [
          'Adım 5’te Oyunu Başlat ile tam ekran önizlemeyi açın.',
          'Ana menü düğmelerini, ses düzeyini, metin hızını ve tüm dallanan seçimleri deneyin.',
          'Manuel bir kayıt oluşturup Yükle ve Devam Et akışını doğrulayın.',
          'Export öncesi açılan Preflight uyarısı varsa Eksik Medya, Boş Diyalog veya Kopuk Sahne bağlantılarını düzeltin.',
        ],
      },
    ],
  },
  {
    id: 'export',
    number: '10',
    shortTitle: 'Dışa Aktarma',
    title: 'Dışa Aktarma Seçenekleri',
    intro:
      'TaleBound üç gerçek dışa aktarma paketi sunar: Tek Dosya HTML, ZIP Paketi ve PWA Paketi.',
    targetStep: 5,
    diagram: 'export-modes',
    diagramCaption: 'Desteklenen 3 dışa aktarma paketi. Ayrı bir "CDN tabanlı HTML" dışa aktarma modu yoktur.',
    cards: [
      {
        id: 'ex-modes',
        title: 'Tek HTML, ZIP ve PWA Karşılaştırması',
        summary:
          'Oyununuzun boyutuna ve yayınlayacağınız platforma göre en uygun paketi seçin.',
        bullets: [
          'Tek HTML (single-html): Tüm görseller ve sesler Base64 olarak tek bir .html dosyasına gömülür. Küçük projeler ve e-posta/sohbet paylaşımı için pratiktir; 40 MB üzeri medyada ZIP önerilir.',
          'ZIP Paketi (zip-package): index.html ve ayrı assets/ klasörü üretir. Büyük projeler, itch.io ve web sunucuları için en sağlıklı ve hızlı seçenektir.',
          'PWA Paketi (pwa-package): manifest.webmanifest, sw.js servis işçisi, isteğe bağlı offline.html ve uygulama ikonlarını içeren kurulabilir web uygulaması paketidir.',
        ],
      },
      {
        id: 'ex-offline-fonts',
        title: 'Çevrimdışı Katı Mod ve Google Fonts Davranışı',
        summary:
          'Dış ağ isteği olup olmayacağını Çevrimdışı Katı Mod (offlineStrict) anahtarıyla yönetebilirsiniz.',
        bullets: [
          'Kapalıyken (varsayılan): Seçtiğiniz oyun yazı tipi Google Fonts üzerinden yüklenir; internet yoksa tarayıcı sistem yazı tipine döner.',
          'Açıkken (offlineStrict / offlineStrictFonts): HTML çıktısından tüm Google Fonts bağlantıları kaldırılır; oyun sıfır dış ağ isteğiyle tamamen çevrimdışı çalışır.',
          'Bilgilendirme: TaleBound’da ayrıca bir "CDN tabanlı HTML" dışa aktarma düğmesi bulunmaz; tek harici kaynak varsayılan Google Fonts bağlantısıdır.',
        ],
      },
    ],
  },
  {
    id: 'pwa',
    number: '11',
    shortTitle: 'PWA Hazırlığı',
    title: 'PWA Hazırlığı ve Uygulama Kimliği',
    intro:
      'Oyununuzun masaüstü ve mobil cihazlara kurulabilir bir uygulama gibi davranması için Uygulama Kimliği (App Identity) ve PWA profil ayarlarını tamamlayın.',
    targetStep: 5,
    diagram: 'pwa-layers',
    diagramCaption: 'PWA paketinin üç katmanı: kimlik bilgileri/ikonlar, web manifesti ve servis işçisi önbelleği.',
    cards: [
      {
        id: 'pwa-identity',
        title: 'Uygulama Kimliği (App Identity) Alanları',
        summary:
          'Üst çubuktan veya Adım 5’teki PWA kartından Uygulama Kimliği penceresini açın.',
        bullets: [
          'Uygulama adı (maks. 80 karakter) ve Kısa ad (maks. 30, önerilen ≤ 12 karakter).',
          'Açıklama (maks. 500 karakter) ve Yapımcı / Yazar (maks. 120 karakter).',
          'Tema rengi ve Arka plan rengi (özel renk seçici ile düzenlenir).',
          'Görüntüleme modu: standalone, fullscreen, minimal-ui veya browser.',
          'Ekran yönelimi: any, landscape veya portrait.',
          'start_url ve scope ipuçları (varsayılan ./).',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Uygulama Kategorisi seçim alanı arayüzden kaldırılmıştır; manifest içinde gereksiz kategori doldurmanız gerekmez.',
          },
        ],
      },
      {
        id: 'pwa-icons',
        title: 'İkon ve Splash Yuvaları (9 Boyut)',
        summary:
          'Tam kurulum uyumluluğu için en az zorunlu 3 ikon yuvasını doldurun; maskable ikonlar %80 güvenli alan kuralına uyar.',
        bullets: [
          'Zorunlu: favicon (64×64), icon-192 (192×192) ve icon-512 (512×512).',
          'İsteğe bağlı: favicon-16 (16×16), favicon-32 (32×32), favicon-48 (48×48), apple-touch-icon (180×180), maskableIcon (512×512, %80 güvenli alan) ve splashImage (1080×1920).',
          'Tüm görseller kare (splash hariç) ve PNG/JPEG/WebP/GIF/AVIF formatında olmalıdır.',
        ],
      },
      {
        id: 'pwa-profiles',
        title: 'PWA Profilleri, HTTPS ve Çevrimdışı Önbellek',
        summary:
          'Servis işçisinin çalışması ve kurulum penceresinin çıkması tarayıcı güvenlik kurallarına bağlıdır.',
        bullets: [
          '3 profil: standalone (40 MB önbellek), offline-ready (80 MB önbellek + çevrimdışı katı fontlar) ve zip-package (kurulum istemi kapalı).',
          'Kurulum (Install) ve Service Worker için oyun mutlaka HTTPS üzerinden (veya yerel testte localhost) sunulmalıdır; doğrudan file:// olarak açıldığında SW çalışmaz.',
          'Yeni sürüm yayınlarken cacheVersion değerini güncellemeniz oyuncuların eski önbellekten kurtulmasını sağlar.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    number: '12',
    shortTitle: 'Sorun Giderme',
    title: 'Sorun Giderme',
    intro:
      'Sık karşılaşılan yükleme, ses, sahne akışı, kayıt ve dışa aktarma sorunlarının hızlı çözümleri.',
    cards: [
      {
        id: 'ts-project-media',
        title: 'Proje Açılmıyor, Görseller Eksik veya Ses Çalmıyor',
        summary:
          'İlk kontrol edeceğiniz yer medya havuzu ve tarayıcı izinleridir.',
        bullets: [
          'Proje açılmıyorsa: Dosyanın .talebound.zip veya geçerli bir .json yedeği olduğundan emin olun; SVG/XML içeren paketler güvenlik nedeniyle engellenir.',
          'Görsel görünmüyorsa: Adım 4 veya Preflight raporundaki eksik assetId uyarılarına bakın ve dosyayı havuza yeniden yükleyin.',
          'Ses çalmıyorsa: Tarayıcılar otomatik ses oynatmayı engeller; oyuncunun önce ekrana tıklaması gerekir. Ayrıca ses seviyesinin ve dosya formatının (MP3/OGG önerilir) doğru olduğunu kontrol edin.',
        ],
      },
      {
        id: 'ts-scenes-saves',
        title: 'Kırık Sahne Bağlantısı, Takılan Diyalog ve Kayıt Sorunları',
        summary:
          'Akış kilitlenmelerini Adım 3 ve Adım 5 Preflight kontrolüyle hızla yakalayın.',
        bullets: [
          'Kırık bağlantı / kayıp seçim: Hedefi silinmiş sahnelere veya boş etiketli seçimlere bakın. Koşullu bir seçimin hiç görünmemesi değişken adının/değerinin eşleşmediğini gösterir.',
          'Diyalog takılıyorsa: Karakter hareketi (before-dialogue) süresi bitmeden veya hedef sahne döngüye girdiğinde geçiş bekleyebilir; hareket zamanlamasını ve nextSceneId ayarını kontrol edin.',
          'Oyuncu kayıtları yüklenmiyorsa: Kayıtlar aynı domain ve tarayıcı profiline bağlıdır. Gizli sekme veya file:// yolu farklı depolama alanı açabilir; ZIP/PWA oyununu localhost veya HTTPS’ten test edin.',
        ],
      },
      {
        id: 'ts-export-pwa-mobile',
        title: 'HTML Export, PWA Kurulumu ve Mobil Taşma',
        summary:
          'Yayınlama öncesi son teknik kontroller.',
        bullets: [
          'Tek HTML çok büyükse veya donuyorsa: Toplam ham medya 40 MB’ı geçtiğinde Base64 boyutu katlanır; ZIP Paketine geçin ve büyük WAV dosyalarını MP3/OGG yapın.',
          'PWA kurulum düğmesi çıkmıyorsa: HTTPS kullanıldığını, 192×192 ve 512×512 ikonların yüklendiğini ve sw.js / manifest.webmanifest dosyalarının kök dizinden sunulduğunu kontrol edin.',
          'Mobilde taşma veya kesilme varsa: Adım 1’de seçili en-boy oranını (özellikle dikey projelerde 1080×1920) ve Adım 2 Yerleşim Editöründeki telefon önizlemesini kontrol edin.',
        ],
      },
    ],
  },
  {
    id: 'best-practices',
    number: '13',
    shortTitle: 'İpuçları',
    title: 'İpuçları ve İyi Uygulamalar',
    intro:
      'Daha temiz, hızlı ve hatasız görsel roman projeleri üretmek için pratik öneriler.',
    cards: [
      {
        id: 'bp-planning',
        title: 'Üretim ve Medya Optimizasyonu',
        summary:
          'Küçük ve düzenli dosyalar hem editör hızını hem de oyuncu deneyimini iyileştirir.',
        bullets: [
          'Önce çözünürlüğünüzü (Adım 1) sabitleyin, görsellerinizi bu en-boy oranına göre hazırlayın.',
          'Şeffaf karakter sprite’ları için PNG veya WebP; fotoğraf/arka plan için WebP/JPEG; müzik için MP3/OGG kullanın.',
          'Her önemli bölüm sonunda üst menüden tarihli bir .talebound.zip yedeği saklayın.',
        ],
      },
      {
        id: 'bp-ux-qa',
        title: 'Okunabilirlik, Dallanma ve Yayın Öncesi Test',
        summary:
          'Yayınlamadan önce projenizi gerçek oyuncu gözüyle test edin.',
        bullets: [
          'Diyalog kutusu arka planı ile metin rengi arasında güçlü kontrast bırakın; özel renk seçiciden koyu/açık ton dengesini kontrol edin.',
          'Değişken adlarını kısa, tutarlı ve Türkçe karaktersiz tutun (ör. has_key, trust_score).',
          'Oyunu hem masaüstü hem telefon genişliğinde test edin; çevrimdışı dağıtım yapacaksanız offlineStrict seçeneğini açın.',
        ],
      },
    ],
  },
];

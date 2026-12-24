import type {GuideSection} from './types';

export const GUIDE_SECTIONS_AZ: GuideSection[] = [
  {
    id: 'about',
    number: '01',
    shortTitle: 'Haqqında',
    title: 'TaleBound Haqqında',
    intro:
      'TaleBound, kod yazmadan brauzerdə işləyən interaktiv vizual romanlar və şaxələnən hekayələr yaratmaq üçün nəzərdə tutulmuş yerli-əsaslı (local-first) yaradıcılıq studiyasıdır.',
    diagram: 'workflow',
    diagramCaption: 'TaleBound 5 addımlı istehsal axını: vizual dizayn, əsas menyu, səhnə redaktoru, xülasə və ixrac.',
    cards: [
      {
        id: 'about-what',
        title: 'TaleBound Nədir və Nə Üçün Yaradılıb?',
        summary:
          'Hekayə müəlliflərinin, müstəqil tərtibatçıların və rəssamların fikirdən oynana bilən veb oyuna sürətlə keçməsini təmin edir.',
        paragraphs: [
          'Vizual roman (visual novel) arxa plan təsvirləri, personaj rəsmləri, dialoq qutusu, musiqi və oyunçu seçimləri ilə irəliləyən interaktiv hekayə janrıdır.',
          'TaleBound bütün redaktə prosesini brauzerinizdə yerinə yetirir: serverə fayl yükləməyə və ya hesab açmağa ehtiyac yoxdur. Layihə məlumatları və media faylları yalnız öz brauzerinizdəki IndexedDB yaddaşında saxlanılır.',
        ],
        bullets: [
          'Kimlər istifadə edə bilər: Yazıçılar, illüstratorlar, tələbələr, game jam komandaları və fərdi tərtibatçılar.',
          'Hansı janrlar yaradıla bilər: Sirr, qorxu, elmi fantastika, dram, komediya, tədris ssenariləri və qısa hekayələr.',
          'Bulud hesabı və ya çoxistifadəçili server yoxdur; ehtiyat nüsxələr .talebound.zip paketləri ilə əl ilə saxlanılır.',
        ],
      },
      {
        id: 'about-core-features',
        title: 'Əsas İmkanlar və İş Məntiqi',
        summary:
          'Studiyada real işləyən bütün əsas alətlər beş addım ətrafında toplanıb.',
        bullets: [
          '1. Vizual Dizayn: Oyun təsvir ölçüsü və tərəf nisbəti (tək mərkəz), şrift, dialoq qutusu çərçivəsi/şəffaflığı, tətbiqdaxili rəng seçici, çap maşını səsi və sürəti.',
          '2. Əsas Menyu: Oyun başlığı, arxa plan, musiqi, açılış şəkli (splash), düymə stilləri, alt ekranlar və vizual X/Y/Z yerləşdirmə redaktoru.',
          '3. Səhnə Redaktoru: Səhnə yaratma, dialoq və danışan, çoxdilli tərcümələr, A→B personaj hərəkəti və 15 alqoritmli Dither Lab.',
          '4. Xülasə və Vəziyyət: Layihə tamlığı, səhnə sayı və media yaddaşı yoxlanışı.',
          '5. Önizləmə və İxrac: Tam ekran oyun testi, Tək HTML, ZIP Paketi və PWA Paketi ixracı.',
        ],
        callouts: [
          {
            tone: 'info',
            title: 'Əhatə Qeydi',
            text: 'TaleBound hazırda yalnız Tək HTML, ZIP Paketi və PWA Paketi yaradır. Ayrı "CDN əsaslı HTML" ixrac rejimi, bulud sinxronizasiyası və ya əsas menyuda ayrı "Otaq" xəritə redaktoru mövcud deyil.',
          },
        ],
      },
    ],
  },
  {
    id: 'getting-started',
    number: '02',
    shortTitle: 'İlk Başlanğıc',
    title: 'İlk Başlanğıc',
    intro:
      'Studiya interfeysi ilə tanış olun, yeni layihə başladın və etibarlı ehtiyat nüsxə vərdişi qazanın.',
    targetStep: 1,
    cards: [
      {
        id: 'gs-workspace',
        title: 'İş Sahələri və Üst Panel',
        summary:
          'Üst paneldən layihə əməliyyatlarına, bələdçiyə, tətbiq kimliyinə (PWA), interfeys dilinə və temaya keçə bilərsiniz.',
        bullets: [
          'Addım keçid paneli: 1-dən 5-ə qədər bütün mərhələlər arasında məlumat itirmədən keçin.',
          'Canlı Önizləmə bölməsi: Dizayn və səhnə dəyişikliklərini dərhal göstərir; təsvir ölçüsü nişanı yalnız oxumaq üçündür.',
          'Üst menyu əməliyyatları: .talebound.zip / .json layihə ixracı və idxalı, Yeni Layihə və Tam Ekran rejimi.',
        ],
      },
      {
        id: 'gs-first-project',
        title: 'İlk Layihəni Başlatmaq Üçün Addımlar',
        summary:
          'Boş layihədən oynana bilən ilk səhnəyə ən qısa yolla çatmaq üçün bu ardıcıllığı izləyin.',
        steps: [
          'Addım 1 (Vizual Dizayn): Əvvəlcə oyun təsvir ölçüsünü (standart 1280×720, 16:9) seçin; sonra şrift, rənglər və çap maşını effektini təyin edin.',
          'Addım 2 (Əsas Menyu): Oyun başlığını, alt başlığı, arxa plan şəklini və istəyə bağlı menyu musiqisini əlavə edin.',
          'Addım 3 (Səhnə Redaktoru): İlk səhnəni yaradın, arxa plan və dialoq yazın; ən azı bir personaj və ya seçim əlavə edib əlaqəni qurun.',
          'Addım 4 (Xülasə və Vəziyyət): Çatışmayan media və ya qırıq əlaqə xəbərdarlığı olub-olmadığını yoxlayın.',
          'Addım 5 (Önizləmə və İxrac): Oyunu başdan-sona test edin və uyğun paketi endirin.',
        ],
        callouts: [
          {
            tone: 'tip',
            title: 'Avtomatik Yaddaş və Ehtiyat Nüsxə',
            text: 'TaleBound dəyişikliklərinizi avtomatik IndexedDB-yə yazır. Böyük dəyişikliklərdən əvvəl üst menyudan .talebound.zip ehtiyat nüsxəsi endirmək tövsiyə olunur.',
          },
        ],
      },
      {
        id: 'gs-reopen',
        title: 'Layihənin Saxlanılması və Yenidən Açılması',
        summary:
          'Brauzer məlumatları təmizləndikdə layihəni itirməmək üçün ixrac edilmiş paketi saxlayın.',
        bullets: [
          '.talebound.zip: Layihə parametrlərini və yüklədiyiniz bütün şəkil/səs fayllarını tək paketdə saxlayır.',
          '.json: Yalnız layihə strukturunu idxal/ixrac etmək üçündür; media fayllarını daxil etmir.',
          'Eyni layihəni iki tabda açsanız, məlumatların üzərinə yazılmasının qarşısını almaq üçün köhnə tabda avtomatik yaddaş kilidlənir.',
        ],
      },
    ],
  },
  {
    id: 'visual-design',
    number: '03',
    shortTitle: 'Vizual Dizayn',
    title: 'Vizual Dizayn və Tema Parametrləri',
    intro:
      'Addım 1 (Vizual Dizayn), oyunun təsvir ölçüsünü, tərəf nisbətini, tipoqrafiyasını, dialoq qutusu üslubunu, rənglərini və çap maşını hissini təyin etdiyiniz yeganə mərkəzdir.',
    targetStep: 1,
    cards: [
      {
        id: 'vd-resolution',
        title: 'Oyun Təsvir Ölçüsü və Tərəf Nisbəti (Tək Mərkəz)',
        summary:
          'Təsvir ölçüsü və tərəf nisbəti yalnız 1. Vizual Dizayn addımında dəyişdirilir; Önizləmə, Əsas Menyu və bütün İxrac çıxışları bu tək ayarı oxuyur.',
        bullets: [
          '1280 × 720 (16:9) — Standart üfüqi masaüstü və veb nisbəti.',
          '1600 × 900 (16:9) — Yüksək aydınlıqlı üfüqi səhnə.',
          '1920 × 1080 (16:9) — Full HD üfüqi quruluş.',
          '1080 × 1920 (9:16) — Şaquli mobil / qısa hekayə formatı.',
          '1024 × 768 (4:3) — Klassik retro / kvadrata yaxın görünüş.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Əsas Menyu və Önizləmə & İxrac ekranlarındakı təsvir ölçüsü nişanı yalnız məlumat üçündür. Köhnə hazır janr şablonu kartları (Qorxu/Komediya/Dram və s.) ləğv edilib; dizaynınızı birbaşa özünüz tənzimləyirsiniz.',
          },
        ],
      },
      {
        id: 'vd-typography-box',
        title: 'Şrift, Dialoq Qutusu və Şəffaflıq',
        summary:
          'Hekayənizin oxunaqlılığını və atmosferini 11 şrift və 5 çərçivə üslubu ilə formalaşdırın.',
        bullets: [
          'Şriftlər: Pixelify Sans (standart), Silkscreen, Courier Prime, Cormorant Garamond, Lora, Bricolage Grotesque, Nunito, Plus Jakarta Sans, JetBrains Mono, Chakra Petch və Noto Sans.',
          'Çərçivə üslubları: Pixel Stepped, Double Frame, Thin Solid, Rounded Soft və Minimal Flat.',
          'Dialoq qutusu şəffaflığı sürgülə tənzimlənir; arxa plan şəklinin görünməsi ilə mətn kontrastını tarazlayın.',
        ],
      },
      {
        id: 'vd-color-picker',
        title: 'Xüsusi Tətbiqdaxili Rəng Seçici',
        summary:
          'Bütün rəng sahələri əməliyyat sistemi pəncərəsi əvəzinə TaleBound-un tünd temalı xüsusi rəng seçicisini açır.',
        bullets: [
          'HEX, RGB və HSL dəyərlərini birbaşa görmək və əl ilə redaktə etmək mümkündür.',
          'Rəng tonu, dolğunluq və parlaqlıq nəzarəti ilə hazır palitralar bir pəncərədə toplanıb.',
          'Əvvəlki və yeni rəng yan-yana müqayisə olunur; Tətbiq et düyməsini basmadan mövcud rəng itmir, Ləğv et ilə geri qayıdılır.',
          'Telefon, planşet və masaüstü ekranlara tam uyğundur.',
        ],
      },
      {
        id: 'vd-typewriter',
        title: 'Çap Maşını Səsi və Yazı Animasiyası Sürəti',
        summary:
          'Mətnin ekrana yazılma sürətini və düymə səsini seçib dərhal sınaqdan keçirin.',
        bullets: [
          'Səs variantları: Bağlı (none), Klassik Çap Maşını (classic-typewriter), Yumşaq Klaviatura (soft-keyboard) və Retro 8-Bit (retro-8bit).',
          'Sürət hazır ayarları: Yavaş (60 ms), Orta (34 ms), Sürətli (16 ms) + dəqiq ms sürgüsü.',
          'İstəsəniz Addım 3-də ayrı-ayrı səhnələr üçün fərdi çap maşını ayarı təyin edə bilərsiniz.',
        ],
      },
    ],
  },
  {
    id: 'main-menu',
    number: '04',
    shortTitle: 'Əsas Menyu',
    title: 'Əsas Menyu Dizaynı',
    intro:
      'Addım 2-də oyunçuların oyunu açdıqda görəcəyi başlıq ekranını, arxa planı, musiqini, düymələri və elementlərin X/Y/Z mövqelərini dizayn edin.',
    targetStep: 2,
    diagram: 'coords',
    diagramCaption: 'Əsas Menyu Yerləşdirmə Redaktoru: 9 lövbər nöqtəsi, X/Y koordinatları (% / px / center) və Z qat sırası (-100 … +100).',
    cards: [
      {
        id: 'mm-identity',
        title: 'Başlıq, Arxa Plan, Musiqi və Açılış (Splash)',
        summary:
          'Oyunun ilk təəssüratını yaradan vizual və səs elementlərini qurun.',
        bullets: [
          'Oyun başlığı və alt başlığı: Seçdiyiniz oyun dilinə uyğun görünür.',
          'Arxa plan şəkli: Media qovluğundan sürükləyib-buraxın və ya yükləyin; Dither Lab effekti verilə bilər.',
          'Menyu musiqisi: Brauzer səs qaydalarına uyğun olaraq oyunçunun ilk toxunuşundan sonra çalır.',
          'Tərtibatçı giriş (Intro) şəkli: Əsas menyudan əvvəl görünən qısa açılış təsviri və müddəti.',
        ],
      },
      {
        id: 'mm-buttons',
        title: 'Menyu Seçimləri və Düymə Görünüşü',
        summary:
          'Oyunçuların görəcəyi əməliyyat düymələrini və alt ekran mətnlərini fərdiləşdirin.',
        bullets: [
          'Standart düymələr: Oyna, Davam Et, Yeni Oyun, Yüklə, Saxla, Qalereya, Parametrlər, Haqqında/Müəlliflər və Çıxış.',
          'Düymə mətni, düzləndirmə (sol/mərkəz/sağ), çərçivə qalınlığı/radiusu/üslubu və rənglər tənzimlənir.',
          'Müəlliflər (Credits) bölməsinin mətnləri, media mənbələri və təşəkkürlər birbaşa burada yazılır.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Əsas menyuda ayrı "Otaq" xəritə redaktoru yoxdur. Personajların səhnədə yerləşdiyi standart və xüsusi səhnə mövqeləri Addım 3 Səhnə Redaktorundadır.',
          },
        ],
      },
      {
        id: 'mm-layout-editor',
        title: 'Vizual Yerləşdirmə Redaktoru: X/Y/Z, Lövbər, Xətkeş və Düzləndirmə',
        summary:
          'Xüsusi düzülüşü aktiv etdikdə bütün menyu elementlərini sürükləyərək və ya dəqiq koordinatlarla yerləşdirin.',
        bullets: [
          'Lövbər (Anchor): 9 nöqtədən biri (top-left … center … bottom-right) elementin istinad kənarını müəyyən edir.',
          'Koordinat vahidi: % (faiz), px (piksel) və ya center (mərkəz ofsetli).',
          'Z Qat Sırası: -100 ilə +100 arası; böyük Z dəyəri elementi önə çıxarır.',
          'Xətkeş, tor və bələdçi xətləri: 8 / 10 / 16 / 20 / 25 / 40 / 50 px addımlarla tora yapışdırma (snap-to-grid).',
          'Çoxlu seçimlə düzləndirmə, kilidləmə, gizlətmə, xüsusi element əlavə etmə və 40 addımlı Geri Al / Təkrarla.',
          'Cihaz önizləməsi: Masaüstü, planşet və telefon ölçülərində üst-üstə düşməni yoxlayın.',
        ],
      },
    ],
  },
  {
    id: 'scene-editor',
    number: '05',
    shortTitle: 'Səhnə Redaktoru',
    title: 'Səhnə Redaktoru',
    intro:
      'Addım 3 hekayənizin mərkəzidir: səhnələr yaradın, arxa plan və musiqi bağlayın, personajları hərəkət etdirin və dialoqları yazın.',
    targetStep: 3,
    cards: [
      {
        id: 'se-scenes',
        title: 'Səhnə Yaratma, Sıralama və Çoxdillilik',
        summary:
          'Hekayə axınınızı xətti və ya şaxələnən səhnələr şəklində idarə edin.',
        bullets: [
          'Yeni səhnə əlavə etmə, nüsxəsini çıxarma, yuxarı/aşağı daşıma və silmə.',
          'Alt səhnə (Child Scene) yaratma: Seçimdən birbaşa bağlı yeni səhnə açaraq budaq strukturunu sürətli qurun.',
          'Hər səhnədə danışan adı, dialoq mətni və əlavə oyun dilləri üçün tərcümə sahələri mövcuddur.',
          'Dil dəyişdirici görünüşü (düymələr və ya açılan siyahı) çoxdilli oyunlarda görünür.',
        ],
      },
      {
        id: 'se-media-audio',
        title: 'Arxa Plan, Musiqi və Dither Lab',
        summary:
          'Təsvirlərə piksel/retro dokusu əlavə edin və səhnə səslərini idarə edin.',
        bullets: [
          'Arxa plan: Media qovluğundan sürükləyib-buraxın və ya yükləyin; piksel-art işarəsi aydın miqyaslamanı qoruyur.',
          'Səs rejimi: Əvvəlki səhnənin musiqisini davam etdir, yeni xüsusi səs çal və ya səssiz et.',
          'Dither Lab: 15 alqoritm (Bayer 2×2–16×16, Clustered Dot, Blue Noise, Floyd-Steinberg, Atkinson, JJN, Stucki, Sierra, Sierra Lite, Scanline, Random Grain) və retro palitralar.',
        ],
      },
      {
        id: 'se-characters',
        title: 'Personaj Əlavə Etmə, Mövqe və A→B Hərəkət Testi',
        summary:
          'Bir neçə personaj təsvirini səhnəyə yerləşdirib giriş və hərəkət animasiyalarını dərhal yoxlayın.',
        bullets: [
          'Standart səhnə mövqeləri (Sol, Mərkəz, Sağ, Ön plan, Arxa plan, Səhnədən kənar) və ya öz xüsusi mövqeləriniz.',
          'A və B nöqtələri: Səhnə üzərində klikləməklə və ya % koordinat daxil etməklə başlanğıc və hədəf nöqtəsi təyin edin.',
          'Zamanlama: Səhnə ilə birlikdə (with-scene) və ya dialoq başlamazdan əvvəl (before-dialogue).',
          'Yön/çevirmə: Avtomatik (auto), normal və ya üfüqi çevrilmiş (flipped).',
          'Hərəkət Testi (Oynat/Dayandır) düyməsi ilə A→B keçidini dərhal izləyin.',
        ],
      },
    ],
  },
  {
    id: 'branching',
    number: '06',
    shortTitle: 'Şaxələnmə & Seçim',
    title: 'Hekayə Şaxələnməsi və Seçimlər',
    intro:
      'Seçimləri hədəf səhnələrə bağlayın, hekayə dəyişənləri ilə qərarları xatırlayın və şərtli seçimlər yaradın.',
    targetStep: 3,
    diagram: 'branching',
    diagramCaption: 'Oyunçunun gördüyü seçimlər boş mətn və dəyişən şərti yoxlanışından keçdikdən sonra göstərilir.',
    cards: [
      {
        id: 'br-choices',
        title: 'Seçim Əlavə Etmə və Səhnə Əlaqələri',
        summary:
          'Bir səhnədən bir neçə istiqamətə ayrılmaq üçün seçim kartlarından istifadə edin.',
        bullets: [
          'Hər seçim mətni bir hədəf səhnəyə bağlanır; hədəf seçilməzsə ixracdan əvvəl xəbərdarlıq göstərilir.',
          'Alt Səhnə Yarat düyməsi həmin seçimə bağlı yeni səhnəni avtomatik yaradıb əlaqələndirir.',
          'Mətni boş olan və ya şərti ödənilməyən seçimlər oyunçu ekranında gizlədilir.',
        ],
      },
      {
        id: 'br-variables',
        title: 'Hekayə Dəyişənləri və Şərtlər',
        summary:
          'Bayraqlar, xallar və ya münasibət sayğacları ilə dinamik hekayə budaqları qurun.',
        bullets: [
          'Dəyişən əməliyyatları (effects): set (təyin et), add (artır/azalt), toggle (dəyişdir) və clear (təmizlə).',
          'Şərt operatorları: truthy (doğru/dolu), eq (=), neq (≠), gt (>), gte (≥), lt (<), lte (≤).',
          'Dəyişənlər həm səhnəyə girişdə, həm də seçim klikləndikdə yenilənə bilər.',
        ],
        exampleLabel: 'Nümunə Axın',
        exampleText: 'Bir seçimdə "acar_var" dəyişənini set: true edin; bağlı qapı səhnəsində "Qapını aç" seçiminə condition: acar_var (truthy) əlavə edin.',
        code: `effect:   { variable: "acar_var", op: "set", value: true }
condition:{ variable: "acar_var", operator: "truthy" }`,
      },
    ],
  },
  {
    id: 'media',
    number: '07',
    shortTitle: 'Media İdarəsi',
    title: 'Media və Fayl İdarəetməsi',
    intro:
      'Şəkil və səs fayllarının dəstəklənən formatlarını, ölçü limitlərini və təhlükəsizlik qaydalarını öyrənin.',
    cards: [
      {
        id: 'md-formats',
        title: 'Dəstəklənən Formatlar və Təhlükəsizlik',
        summary:
          'TaleBound yalnız təhlükəsiz raster şəkilləri və yayılmış brauzer səs formatlarını qəbul edir.',
        bullets: [
          'Şəkil formatları: PNG, JPEG, WebP, GIF və AVIF.',
          'Səs formatları: MP3, OGG, WAV, M4A, AAC, FLAC və WebM.',
          'Təhlükəsizlik səbəbilə SVG, SVGZ, HTML, XHTML və XML faylları rədd edilir.',
          'Dəstəklənən şəkillərdə EXIF, GPS, XMP və IPTC metadata yükləmə zamanı təmizlənir.',
        ],
      },
      {
        id: 'md-limits',
        title: 'Fayl Limitləri və Optimallaşdırma',
        summary:
          'Performansı qorumaq və ixrac ölçüsünü nəzarətdə saxlamaq üçün real məhdudiyyətlər:',
        bullets: [
          'Tək şəkil limiti: maksimum 25 MB.',
          'Tək səs faylı limiti: maksimum 50 MB (3 MB-dan böyük WAV fayllarında xəbərdarlıq göstərilir).',
          'Layihə üzrə maksimum media faylı: 1500 qeyd.',
          'Tək HTML ixrac xəbərdarlığı: xam media 40 MB-ı keçdikdə ZIP paketi tövsiyə olunur.',
          'Şəffaflıq və piksel-art qorunur: animasiyalı GIF-lər və piksel-art işarəli şəkillər yenidən ölçüləndirilmir.',
        ],
        callouts: [
          {
            tone: 'tip',
            text: 'Arxa plan musiqiləri üçün iri WAV əvəzinə MP3 və ya OGG istifadə etmək yaddaş və yükləmə vaxtına ciddi qənaət edir.',
          },
        ],
      },
    ],
  },
  {
    id: 'save-system',
    number: '08',
    shortTitle: 'Yaddaş Sistemi',
    title: 'Yaddaş Sistemi (Studiya və Oyunçu)',
    intro:
      'TaleBound iki fərqli saxlama qatına malikdir: studiyadakı layihə yaddaşı və ixrac edilmiş oyundakı oyunçu yuvaları.',
    diagram: 'save-slots',
    diagramCaption: 'Oyunçu yaddaş quruluşu: oyun açarına özəl IndexedDB daxilində Yuva 0 (avtomatik) və Yuva 1–6 (əl ilə).',
    cards: [
      {
        id: 'sv-player',
        title: 'Oyunçu Saxlama Yuvaları və Davam Et',
        summary:
          'Həm studiya daxili pleyerdə, həm də ixrac edilmiş HTML/ZIP/PWA oyunlarında eyni mühərrik işləyir.',
        bullets: [
          '6 əl ilə saxlama yuvası (Yuva 1–6) + 1 avtomatik yuva (Yuva 0 / Auto-Save).',
          'Hər saxlama cari səhnəni, dialoq irəliləyişini, hekayə dəyişənlərini və vaxt nişanını saxlayır.',
          'Oyunçu əsas menyudakı Davam Et və ya Yüklə düyməsi ilə qaldığı səhnəyə qayıdır.',
          'Məlumatlar unikal gameKey açarı ilə IndexedDB-də ayrılır; fərqli oyunlar bir-birinin yaddaşını pozmur.',
        ],
        callouts: [
          {
            tone: 'warning',
            text: 'Yaddaş yalnız yerli brauzerdə saxlanılır. Sayt məlumatları silinərsə, gizli tab bağlanarsa və ya fərqli cihaz/domen işlədilərsə köhnə saxlamalar görünməz.',
          },
        ],
      },
      {
        id: 'sv-studio',
        title: 'Studiya Layihə Yaddaşı və Toqquşma Qoruması',
        summary:
          'Layihəniz avtomatik saxlanılır və birdən çox tab açıq olduqda qorunur.',
        bullets: [
          'Hər dəyişiklik IndexedDB-yə avtomatik yazılır.',
          'Başqa tab layihəni yenilədikdə köhnə tab bunu aşkarlayır və avtomatik yaddaşı kilidləyir.',
          'İşinizi başqa kompüterə köçürmək üçün üst menyudan .talebound.zip ehtiyat nüsxəsi endirin.',
        ],
      },
    ],
  },
  {
    id: 'preview-test',
    number: '09',
    shortTitle: 'Önizləmə & Test',
    title: 'Önizləmə və Test Prosesi',
    intro:
      'İxrac etməzdən əvvəl hekayənizi həm redaktorda, həm də tam oyun pleyerində başdan-sona yoxlayın.',
    targetStep: 5,
    cards: [
      {
        id: 'pt-live',
        title: 'Canlı Səhnə Önizləməsi və Addım 4 Xülasəsi',
        summary:
          'Dizayn dəyişikliklərini dərhal görün, sonra Addım 4-də layihə sağlamlığını yoxlayın.',
        bullets: [
          'Canlı önizləmə rəng, şrift, çərçivə və arxa plan dəyişikliklərini dərhal göstərir.',
          'Addım 4 (Xülasə və Vəziyyət) səhnə sayını, media qovluğunu və çatışmayan əlaqələri xülasə edir.',
          'Təsvir ölçüsü nişanı bütün önizləmələrdə yalnız oxumaq üçündür və Addım 1-dəki ayarı göstərir.',
        ],
      },
      {
        id: 'pt-player',
        title: 'Tam Oyun Pleyeri və İxracdan Əvvəl Yoxlama',
        summary:
          'Addım 5-dəki pleyer ixrac ediləcək oyunla eyni mühərriki işlədir.',
        steps: [
          'Addım 5-də Oyunu Başlat ilə tam ekran önizləməni açın.',
          'Əsas menyu düymələrini, səs səviyyəsini, mətn sürətini və bütün şaxələnən seçimləri sınayın.',
          'Əl ilə saxlama yaradıb Yüklə və Davam Et axınını təsdiqləyin.',
          'İxracdan əvvəlki xəbərdarlıqlarda çatışmayan media, boş dialoq və ya qırıq səhnə əlaqələrini düzəldin.',
        ],
      },
    ],
  },
  {
    id: 'export',
    number: '10',
    shortTitle: 'İxrac',
    title: 'İxrac Variantları',
    intro:
      'TaleBound üç real ixrac paketi təqdim edir: Tək Fayl HTML, ZIP Paketi və PWA Paketi.',
    targetStep: 5,
    diagram: 'export-modes',
    diagramCaption: 'Dəstəklənən 3 ixrac paketi. Ayrı "CDN əsaslı HTML" ixrac rejimi yoxdur.',
    cards: [
      {
        id: 'ex-modes',
        title: 'Tək HTML, ZIP və PWA Müqayisəsi',
        summary:
          'Oyunun həcminə və paylaşacağınız platformaya uyğun paketi seçin.',
        bullets: [
          'Tək HTML (single-html): Bütün şəkil və səslər Base64 kimi tək .html faylına daxil edilir. Kiçik layihələr üçün rahatdır; 40 MB üzərində ZIP tövsiyə olunur.',
          'ZIP Paketi (zip-package): index.html və ayrı assets/ qovluğu yaradır. Böyük layihələr, itch.io və veb serverlər üçün ən optimal seçimdir.',
          'PWA Paketi (pwa-package): manifest.webmanifest, sw.js, istəyə bağlı offline.html və tətbiq ikonlarını daşıyan quraşdırıla bilən veb tətbiq paketidir.',
        ],
      },
      {
        id: 'ex-offline-fonts',
        title: 'Oflayn Qatı Rejim və Google Fonts Davranışı',
        summary:
          'Xarici şəbəkə sorğusunu offlineStrict seçimi ilə idarə edin.',
        bullets: [
          'Bağlı olduqda (standart): Seçilmiş şrift Google Fonts-dan yüklənir; internet yoxdursa sistem şriftinə keçilir.',
          'Açıq olduqda (offlineStrict / offlineStrictFonts): HTML-dən bütün Google Fonts bağlantıları silinir; oyun sıfır xarici sorğu ilə tam oflayn işləyir.',
          'Qeyd: TaleBound-da ayrı "CDN əsaslı HTML" ixrac düyməsi yoxdur; yeganə xarici mənbə standart Google Fonts bağlantısıdır.',
        ],
      },
    ],
  },
  {
    id: 'pwa',
    number: '11',
    shortTitle: 'PWA Hazırlığı',
    title: 'PWA Hazırlığı və Tətbiq Kimliyi',
    intro:
      'Oyunun masaüstü və mobil cihazlara quraşdırıla bilməsi üçün Tətbiq Kimliyi (App Identity) və PWA parametrlərini tamamlayın.',
    targetStep: 5,
    diagram: 'pwa-layers',
    diagramCaption: 'PWA paketinin üç qatı: kimlik məlumatları/ikonlar, veb manifest və servis işçisi keşi.',
    cards: [
      {
        id: 'pwa-identity',
        title: 'Tətbiq Kimliyi (App Identity) Sahələri',
        summary:
          'Üst paneldən və ya Addım 5-dəki PWA kartından Tətbiq Kimliyi pəncərəsini açın.',
        bullets: [
          'Tətbiq adı (maks. 80 simvol) və Qısa ad (maks. 30, tövsiyə ≤ 12 simvol).',
          'Təsvir (maks. 500 simvol) və Müəllif (maks. 120 simvol).',
          'Tema rəngi və Arxa plan rəngi (xüsusi rəng seçici ilə).',
          'Görüntüləmə rejimi: standalone, fullscreen, minimal-ui və ya browser.',
          'Ekran istiqaməti: any, landscape və ya portrait.',
          'start_url və scope göstəriciləri (standart ./).',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Tətbiq Kateqoriyası seçim sahəsi interfeysdən çıxarılıb; manifest daxilində kateqoriya doldurmaq tələb olunmur.',
          },
        ],
      },
      {
        id: 'pwa-icons',
        title: 'İkon və Splash Yuvaları (9 Ölçü)',
        summary:
          'Tam uyğunluq üçün ən azı 3 məcburi ikon yuvasını doldurun; maskable ikonlar 80% təhlükəsiz sahə qaydasına uyğundur.',
        bullets: [
          'Məcburi: favicon (64×64), icon-192 (192×192) və icon-512 (512×512).',
          'İstəyə bağlı: favicon-16, favicon-32, favicon-48, apple-touch-icon (180×180), maskableIcon (512×512) və splashImage (1080×1920).',
          'Bütün ikonlar kvadrat (splash xaric) və PNG/JPEG/WebP/GIF/AVIF olmalıdır.',
        ],
      },
      {
        id: 'pwa-profiles',
        title: 'PWA Profilləri, HTTPS və Oflayn Keş',
        summary:
          'Servis işçisinin aktivləşməsi və quraşdırma təklifi brauzerin HTTPS təhlükəsizlik şərtlərindən asılıdır.',
        bullets: [
          '3 profil: standalone (40 MB keş), offline-ready (80 MB keş + oflayn qatı şriftlər) və zip-package (quraşdırma təklifi bağlı).',
          'Quraşdırma və Service Worker üçün oyun HTTPS üzərindən (və ya yerli testdə localhost) açılmalıdır; birbaşa file:// ilə SW işləmir.',
          'Yeni versiya yayımladıqda cacheVersion dəyərini dəyişin ki, oyunçular köhnə keşdə qalmasın.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    number: '12',
    shortTitle: 'Problemlərin Həlli',
    title: 'Problemlərin Həlli',
    intro:
      'Tez-tez rast gəlinən yükləmə, səs, səhnə axını, yaddaş və ixrac problemlərinin sürətli həlli.',
    cards: [
      {
        id: 'ts-project-media',
        title: 'Layihə Açılmır, Şəkillər Yoxdur və ya Səs Gəlmir',
        summary:
          'İlk olaraq media qovluğunu və brauzer icazələrini yoxlayın.',
        bullets: [
          'Layihə açılmırsa: Faylın .talebound.zip və ya düzgün .json olduğunu yoxlayın; SVG/XML faylları təhlükəsizlik üçün bloklanır.',
          'Şəkil görünmürsə: Addım 4 və ya Preflight hesabatındakı çatışmayan assetId xəbərdarlığına baxıb faylı yenidən yükləyin.',
          'Səs gəlmirsə: Brauzerlər avtomatik səsi bloklayır; oyunçu əvvəlcə ekrana klikləməlidir. Səs səviyyəsini və MP3/OGG formatını yoxlayın.',
        ],
      },
      {
        id: 'ts-scenes-saves',
        title: 'Qırıq Səhnə Əlaqəsi, İlişən Dialoq və Yaddaş Problemləri',
        summary:
          'Axın xətalarını Addım 3 və Addım 5 Preflight yoxlanışı ilə tapın.',
        bullets: [
          'Qırıq əlaqə və ya görünməyən seçim: Silinmiş hədəf səhnələri, boş mətni və dəyişən şərtlərinin dəqiq yazılışını yoxlayın.',
          'Dialoq ilişirsə: before-dialogue hərəkət müddətini və səhnə döngülərini (nextSceneId) nəzərdən keçirin.',
          'Oyunçu yaddaşı yüklənmirsə: Yaddaş domen və brauzer profilinə bağlıdır; ZIP/PWA oyununu localhost və ya HTTPS üzərindən test edin.',
        ],
      },
      {
        id: 'ts-export-pwa-mobile',
        title: 'HTML İxracı, PWA Quraşdırma və Mobil Daşma',
        summary:
          'Yayımdan əvvəl son texniki yoxlamalar.',
        bullets: [
          'Tək HTML çox böyükdürsə: Xam media 40 MB-ı keçdikdə ZIP Paketinə keçin və iri WAV fayllarını MP3/OGG-yə çevirin.',
          'PWA quraşdırma düyməsi çıxmırsa: HTTPS bağlantısını, 192×192 / 512×512 ikonları və sw.js / manifest.webmanifest yollarını yoxlayın.',
          'Mobildə daşma varsa: Addım 1-dəki tərəf nisbətini və Addım 2 Yerləşdirmə Redaktorunun telefon önizləməsini yoxlayın.',
        ],
      },
    ],
  },
  {
    id: 'best-practices',
    number: '13',
    shortTitle: 'Məsləhətlər',
    title: 'Məsləhətlər və Yaxşı Təcrübələr',
    intro:
      'Daha səliqəli, sürətli və xətasız vizual roman layihələri üçün praktik tövsiyələr.',
    cards: [
      {
        id: 'bp-planning',
        title: 'İstehsal və Media Optimallaşdırma',
        summary:
          'Kiçik və nizamlı fayllar həm redaktoru, həm də oyun təcrübəsini sürətləndirir.',
        bullets: [
          'Əvvəlcə təsvir ölçüsünü (Addım 1) sabitləyin və şəkilləri həmin nisbətə uyğun hazırlayın.',
          'Şəffaf personajlar üçün PNG/WebP, arxa planlar üçün WebP/JPEG, musiqi üçün MP3/OGG seçin.',
          'Hər böyük mərhələdən sonra üst menyudan tarixli .talebound.zip ehtiyat nüsxəsi saxlayın.',
        ],
      },
      {
        id: 'bp-ux-qa',
        title: 'Oxunaqlılıq, Şaxələnmə və Yayımdan Əvvəl Test',
        summary:
          'Yayımlamadan əvvəl oyunu real oyunçu kimi yoxlayın.',
        bullets: [
          'Dialoq qutusu fonu ilə mətn rəngi arasında yüksək kontrast saxlayın.',
          'Dəyişən adlarını qısa və ardıcıl yazın (məs. has_key, trust_score).',
          'Oyunu həm masaüstü, həm də telefon ölçüsündə yoxlayın; oflayn paylama üçün offlineStrict seçimini aktiv edin.',
        ],
      },
    ],
  },
];

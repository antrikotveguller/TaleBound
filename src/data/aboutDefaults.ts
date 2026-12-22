import {resolveCoreUiFallback} from '../i18n/languageDetection';
import {
  AboutContactProfile,
  AboutProductionArea,
  AboutSocialLink,
  CoreUiLanguageCode,
  SocialPlatformId,
  UiLanguageCode,
} from '../types/project';

const VALID_PLATFORMS: readonly SocialPlatformId[] = [
  'github',
  'itch',
  'youtube',
  'instagram',
  'linkedin',
  'letterboxd',
  'email',
  'website',
];

export function isValidSocialPlatform(value: unknown): value is SocialPlatformId {
  return typeof value === 'string' && (VALID_PLATFORMS as readonly string[]).includes(value);
}

export function sanitizeExternalUrl(raw: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\0\r\n\t\s<>'"]/.test(trimmed)) {
    return '';
  }

  let candidate = trimmed;
  if (!/^(https?:\/\/|mailto:)/i.test(candidate)) {
    if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(candidate)) {
      candidate = `mailto:${candidate}`;
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s<>'"]*)?$/i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return '';
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'mailto:') {
      const addr = parsed.pathname.trim();
      return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(addr) ? `mailto:${addr}` : '';
    }
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      if (parsed.username || parsed.password || !parsed.hostname) {
        return '';
      }
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

interface LocalizedAboutStrings {
  role: string;
  badge: string;
  birthInfoLabel: string;
  birthInfoValue: string;
  educationLabel: string;
  educationValue: string;
  bioHeading: string;
  bioText: string;
  productionAreasHeading: string;
  areas: Array<{title: string; description: string}>;
  linksHeading: string;
  emailTitle: string;
  footerNote: string;
}

const ABOUT_DEFAULTS_BY_LANG: Record<CoreUiLanguageCode | 'az', LocalizedAboutStrings> = {
  tr: {
    role: 'Geliştirici & Görsel Sanatçı',
    badge: 'TaleBound Yaratıcısı',
    birthInfoLabel: 'Doğum Yeri / Tarihi',
    birthInfoValue: '1 Ağustos 1997 · İstanbul',
    educationLabel: 'Eğitim / Arka Plan',
    educationValue: 'Sakarya Üniversitesi · Resim Bölümü',
    bioHeading: 'Biyografi & Üretim Yaklaşımı',
    bioText:
      'Geleneksel resim disiplininden gelen görsel anlatım duyarlılığını bağımsız oyun geliştirme, deneysel yazılım araçları ve etkileşimli kurgu ile birleştiriyorum. TaleBound; hikâye yazarlarının ve görsel sanatçıların karmaşık kod engellerine takılmadan atmosferik, tek dosya olarak paylaşılabilir ve dither dokulu oyunlar üretebilmesi için tasarlandı.',
    productionAreasHeading: 'Üretim Alanları',
    areas: [
      {
        title: 'Resim & Görsel Sanat',
        description: 'Geleneksel resim altyapısı, renk atmosferi, dither dokuları ve sahne kompozisyonu.',
      },
      {
        title: 'Bağımsız Oyun Geliştirme',
        description: 'Anlatı odaklı 2D oyun tasarımı, sahne akışı ve oynanış prototipleri.',
      },
      {
        title: 'Vibe Coding & Araçlar',
        description: 'Yaratıcı üretimi hızlandıran tarayıcı tabanlı editörler, dışa aktarma araçları ve deneyler.',
      },
      {
        title: 'Hikâye Yazarlığı',
        description: 'Dallanan diyalog yapıları, atmosferik dünya kurgusu ve karakter anlatımı.',
      },
    ],
    linksHeading: 'İletişim & Diğer Projeler',
    emailTitle: 'E-posta',
    footerNote: 'Öneri, geri bildirim ve bağımsız üretim iş birlikleri için dilediğiniz kanaldan ulaşabilirsiniz.',
  },
  en: {
    role: 'Developer & Visual Artist',
    badge: 'Creator of TaleBound',
    birthInfoLabel: 'Birthplace / Date',
    birthInfoValue: 'August 1, 1997 · Istanbul',
    educationLabel: 'Education / Background',
    educationValue: 'Sakarya University · Department of Painting',
    bioHeading: 'Biography & Creative Approach',
    bioText:
      'I blend visual storytelling sensibilities rooted in traditional painting with independent game development, experimental web tooling, and interactive fiction. TaleBound is crafted so writers and visual artists can build atmospheric, dither-textured, self-contained games without fighting complex engine boilerplate.',
    productionAreasHeading: 'Creative Disciplines',
    areas: [
      {
        title: 'Painting & Visual Art',
        description: 'Fine-arts color sensibility, atmospheric staging, dither textures, and composition.',
      },
      {
        title: 'Indie Game Development',
        description: 'Narrative-driven 2D game design, branching scene flows, and compact playable builds.',
      },
      {
        title: 'Vibe Coding & Tools',
        description: 'Browser-native creative editors, exporter pipelines, and experimental utility apps.',
      },
      {
        title: 'Storytelling & Writing',
        description: 'Branching dialogue systems, moody worldbuilding, and character-driven prose.',
      },
    ],
    linksHeading: 'Contact & Other Projects',
    emailTitle: 'Email',
    footerNote: 'Feel free to reach out through any channel for feedback, collaborations, or indie game projects.',
  },
  es: {
    role: 'Desarrollador y Artista Visual',
    badge: 'Creador de TaleBound',
    birthInfoLabel: 'Lugar / Fecha de Nacimiento',
    birthInfoValue: '1 de agosto de 1997 · Estambul',
    educationLabel: 'Formación / Trayectoria',
    educationValue: 'Universidad de Sakarya · Departamento de Pintura',
    bioHeading: 'Biografía y Enfoque Creativo',
    bioText:
      'Combino la sensibilidad visual proveniente de la pintura tradicional con el desarrollo de juegos independientes, herramientas web experimentales y ficción interactiva. TaleBound nació para que autores y artistas visuales puedan crear juegos atmosféricos y portables sin fricción técnica.',
    productionAreasHeading: 'Áreas de Producción',
    areas: [
      {
        title: 'Pintura y Arte Visual',
        description: 'Base pictórica tradicional, atmósfera cromática, tramado dither y composición escénica.',
      },
      {
        title: 'Desarrollo de Juegos Indie',
        description: 'Diseño narrativo en 2D, flujo de escenas ramificado y prototipos jugables.',
      },
      {
        title: 'Vibe Coding y Herramientas',
        description: 'Editores creativos en el navegador, exportadores autónomos y utilidades experimentales.',
      },
      {
        title: 'Escritura Narrativa',
        description: 'Diálogos ramificados, construcción de mundos y narrativa centrada en personajes.',
      },
    ],
    linksHeading: 'Contacto y Otros Proyectos',
    emailTitle: 'Correo Electrónico',
    footerNote: 'Puedes escribir por cualquier canal para comentarios, ideas o colaboraciones independientes.',
  },
  ja: {
    role: '開発者＆ビジュアルアーティスト',
    badge: 'TaleBound 制作者',
    birthInfoLabel: '出身・生年月日',
    birthInfoValue: '1997年8月1日 · イスタンブール',
    educationLabel: '学歴・バックグラウンド',
    educationValue: 'サカリヤ大学 · 絵画学科',
    bioHeading: 'プロフィール＆制作アプローチ',
    bioText:
      '伝統的な絵画表現で培った視覚的感性と、インディーゲーム開発・実験的なWebツール制作・インタラクティブフィクションを融合させています。TaleBoundは、作家やアーティストが複雑な開発環境に縛られず、雰囲気のある単体HTML/ZIPゲームを生み出せるように設計しました。',
    productionAreasHeading: '制作領域',
    areas: [
      {
        title: '絵画＆ビジュアルアート',
        description: 'ファインアートの色彩感覚、ディザ質感、舞台演出と画面構成。',
      },
      {
        title: 'インディーゲーム開発',
        description: '物語重視の2Dゲーム設計、分岐シーン進行、コンパクトなプレイ体験。',
      },
      {
        title: 'Vibe Coding＆ツール制作',
        description: 'ブラウザ完結のクリエイティブエディタ、書き出しパイプライン、実験的ツール。',
      },
      {
        title: 'ストーリー執筆',
        description: '分岐ダイアログ構築、情緒ある世界観設計、キャラクター中心の物語表現。',
      },
    ],
    linksHeading: '連絡先＆その他のプロジェクト',
    emailTitle: 'メール',
    footerNote: 'ご感想や制作のご相談、インディー制作でのコラボレーションはお気軽にご連絡ください。',
  },
  fr: {
    role: 'Développeur & Artiste Visuel',
    badge: 'Créateur de TaleBound',
    birthInfoLabel: 'Lieu / Date de Naissance',
    birthInfoValue: '1er août 1997 · Istanbul',
    educationLabel: 'Formation / Parcours',
    educationValue: 'Université de Sakarya · Département de Peinture',
    bioHeading: 'Biographie & Démarche',
    bioText:
      'J’associe la sensibilité visuelle issue de la peinture traditionnelle au développement de jeux indépendants, aux outils web expérimentaux et à la fiction interactive. TaleBound permet aux auteurs et artistes de concevoir des jeux atmosphériques autonomes sans lourdeur technique.',
    productionAreasHeading: 'Domaines de Création',
    areas: [
      {
        title: 'Peinture & Art Visuel',
        description: 'Sensibilité picturale, atmosphères colorées, trames dither et composition de scène.',
      },
      {
        title: 'Développement de Jeux Indie',
        description: 'Game design narratif en 2D, embranchements scéniques et prototypes jouables.',
      },
      {
        title: 'Vibe Coding & Outils',
        description: 'Éditeurs créatifs dans le navigateur, chaînes d’exportation et outils expérimentaux.',
      },
      {
        title: 'Écriture Narrative',
        description: 'Dialogues à embranchements, univers immersifs et écriture centrée sur les personnages.',
      },
    ],
    linksHeading: 'Contact & Autres Projets',
    emailTitle: 'E-mail',
    footerNote: 'N’hésitez pas à me contacter via ces canaux pour tout retour ou collaboration indépendante.',
  },
  ru: {
    role: 'Разработчик и визуальный художник',
    badge: 'Создатель TaleBound',
    birthInfoLabel: 'Место / дата рождения',
    birthInfoValue: '1 августа 1997 · Стамбул',
    educationLabel: 'Образование',
    educationValue: 'Университет Сакарья · Факультет живописи',
    bioHeading: 'Биография и творческий подход',
    bioText:
      'Я объединяю визуальное повествование из традиционной живописи с разработкой инди-игр, экспериментальными веб-инструментами и интерактивной литературой. TaleBound создан для того, чтобы авторы и художники могли собирать атмосферные, портативные игры с дизерингом без сложных движков и кода.',
    productionAreasHeading: 'Направления работы',
    areas: [
      {
        title: 'Живопись и визуальное искусство',
        description: 'Традиционная школа живописи, работа с цветом, дизеринг-текстуры и композиция сцен.',
      },
      {
        title: 'Разработка инди-игр',
        description: 'Сюжетный 2D-геймдизайн, ветвление сцен и компактные играбельные прототипы.',
      },
      {
        title: 'Vibe Coding и инструменты',
        description: 'Браузерные редакторы для творчества, системы экспорта и экспериментальные утилиты.',
      },
      {
        title: 'Сценаристика и тексты',
        description: 'Ветвящиеся диалоги, атмосферные миры и повествование через персонажей.',
      },
    ],
    linksHeading: 'Контакты и другие проекты',
    emailTitle: 'Электронная почта',
    footerNote: 'Пишите по любому из каналов для отзывов, предложений и совместных инди-проектов.',
  },
  az: {
    role: 'Tərtibatçı və Vizual Rəssam',
    badge: 'TaleBound Yaradıcısı',
    birthInfoLabel: 'Doğum Yeri / Tarixi',
    birthInfoValue: '1 avqust 1997 · İstanbul',
    educationLabel: 'Təhsil / İstiqamət',
    educationValue: 'Sakarya Universiteti · Rəssamlıq Bölməsi',
    bioHeading: 'Tərcümeyi-hal və Yaradıcılıq Yanaşması',
    bioText:
      'Ənənəvi rəssamlıq məktəbindən gələn vizual nəql həssaslığını müstəqil oyun tərtibatı, eksperimental proqram alətləri və interaktiv bədii qurğu ilə birləşdirirəm. TaleBound hekayə müəlliflərinin və vizual rəssamların mürəkkəb kod maneələrinə ilişmədən atmosferik, tək fayl kimi paylaşıla bilən və dither teksturalı oyunlar yaratması üçün hazırlanıb.',
    productionAreasHeading: 'Yaradıcılıq Sahələri',
    areas: [
      {
        title: 'Rəssamlıq və Vizual Sənət',
        description: 'Ənənəvi rəssamlıq bazası, rəng atmosferi, dither teksturaları və səhnə kompozisiyası.',
      },
      {
        title: 'Müstəqil Oyun Tərtibatı',
        description: 'Nəql yönümlü 2D oyun dizaynı, səhnə axını və oyun prototipləri.',
      },
      {
        title: 'Vibe Coding və Alətlər',
        description: 'Brauzer əsaslı yaradıcılıq studiyaları, ixrac sistemləri və eksperimental köməkçi alətlər.',
      },
      {
        title: 'Hekayə və Ssenari Yazıçılığı',
        description: 'Şaxələnən dialoqlar, atmosferik dünyalar və personaj mərkəzli nəql.',
      },
    ],
    linksHeading: 'Bağlantılar və Digər Platformalar',
    emailTitle: 'E-poçt',
    footerNote: 'Təklif, rəy və ya birgə müstəqil layihələr üçün bütün əlaqə kanallarından yaza bilərsiniz.',
  },
};

export function createDefaultAboutProfile(lang: UiLanguageCode = 'tr'): AboutContactProfile {
  const clean = typeof lang === 'string' ? lang.trim().toLowerCase() : 'en';
  const resolvedKey =
    clean === 'az' || clean.startsWith('az-latn') || clean === 'az-az'
      ? 'az'
      : resolveCoreUiFallback(lang);
  const copy = ABOUT_DEFAULTS_BY_LANG[resolvedKey as keyof typeof ABOUT_DEFAULTS_BY_LANG] ?? ABOUT_DEFAULTS_BY_LANG.en;

  const productionAreas: AboutProductionArea[] = copy.areas.map((area, index) => ({
    id: `area_${index + 1}`,
    number: String(index + 1).padStart(2, '0'),
    title: area.title,
    description: area.description,
  }));

  const socialLinks: AboutSocialLink[] = [
    {
      id: 'link_github',
      platform: 'github',
      title: 'GitHub',
      handle: 'antrikotveguller',
      url: 'https://github.com/antrikotveguller',
    },
    {
      id: 'link_itch',
      platform: 'itch',
      title: 'itch.io',
      handle: 'antrikotveguller.itch.io',
      url: 'https://antrikotveguller.itch.io',
    },
    {
      id: 'link_youtube',
      platform: 'youtube',
      title: 'YouTube',
      handle: '@AntrikotVeGuller',
      url: 'https://www.youtube.com/@AntrikotVeGuller',
    },
    {
      id: 'link_instagram',
      platform: 'instagram',
      title: 'Instagram',
      handle: '@antrikotveguller',
      url: 'https://www.instagram.com/antrikotveguller/',
    },
    {
      id: 'link_linkedin',
      platform: 'linkedin',
      title: 'LinkedIn',
      handle: 'in/antrikotveguller',
      url: 'https://www.linkedin.com/in/antrikotveguller/',
    },
    {
      id: 'link_letterboxd',
      platform: 'letterboxd',
      title: 'Letterboxd',
      handle: '@antrikotvegul',
      url: 'https://letterboxd.com/antrikotvegul/',
    },
    {
      id: 'link_email',
      platform: 'email',
      title: copy.emailTitle,
      handle: 'antrikotveguller@gmail.com',
      url: 'mailto:antrikotveguller@gmail.com',
    },
  ];

  return {
    name: 'Arif Kılıç',
    role: copy.role,
    badge: copy.badge,
    birthInfoLabel: copy.birthInfoLabel,
    birthInfoValue: copy.birthInfoValue,
    educationLabel: copy.educationLabel,
    educationValue: copy.educationValue,
    bioHeading: copy.bioHeading,
    bioText: copy.bioText,
    productionAreasHeading: copy.productionAreasHeading,
    productionAreas,
    linksHeading: copy.linksHeading,
    socialLinks,
    footerNote: copy.footerNote,
  };
}

export function normalizeAboutProfile(
  raw: Partial<AboutContactProfile> | undefined | null,
  fallbackLang: UiLanguageCode = 'tr',
): AboutContactProfile {
  const defaults = createDefaultAboutProfile(fallbackLang);
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const productionAreas: AboutProductionArea[] =
    Array.isArray(raw.productionAreas) && raw.productionAreas.length > 0
      ? raw.productionAreas.map((item, idx) => ({
          id:
            typeof item?.id === 'string' && item.id.trim()
              ? item.id
              : `area_${idx + 1}`,
          number:
            typeof item?.number === 'string' && item.number.trim()
              ? item.number.trim()
              : String(idx + 1).padStart(2, '0'),
          title: typeof item?.title === 'string' ? item.title : '',
          description: typeof item?.description === 'string' ? item.description : '',
        }))
      : defaults.productionAreas;

  const socialLinks: AboutSocialLink[] = Array.isArray(raw.socialLinks)
    ? raw.socialLinks.map((item, idx) => ({
        id:
          typeof item?.id === 'string' && item.id.trim()
            ? item.id
            : `link_${idx + 1}`,
        platform: isValidSocialPlatform(item?.platform) ? item.platform : 'website',
        title: typeof item?.title === 'string' ? item.title : '',
        handle: typeof item?.handle === 'string' ? item.handle : '',
        url: typeof item?.url === 'string' ? sanitizeExternalUrl(item.url) : '',
      }))
    : defaults.socialLinks;

  return {
    name: typeof raw.name === 'string' ? raw.name : defaults.name,
    role: typeof raw.role === 'string' ? raw.role : defaults.role,
    badge: typeof raw.badge === 'string' ? raw.badge : defaults.badge,
    birthInfoLabel:
      typeof raw.birthInfoLabel === 'string' ? raw.birthInfoLabel : defaults.birthInfoLabel,
    birthInfoValue:
      typeof raw.birthInfoValue === 'string' ? raw.birthInfoValue : defaults.birthInfoValue,
    educationLabel:
      typeof raw.educationLabel === 'string' ? raw.educationLabel : defaults.educationLabel,
    educationValue:
      typeof raw.educationValue === 'string' ? raw.educationValue : defaults.educationValue,
    bioHeading: typeof raw.bioHeading === 'string' ? raw.bioHeading : defaults.bioHeading,
    bioText: typeof raw.bioText === 'string' ? raw.bioText : defaults.bioText,
    productionAreasHeading:
      typeof raw.productionAreasHeading === 'string'
        ? raw.productionAreasHeading
        : defaults.productionAreasHeading,
    productionAreas,
    linksHeading: typeof raw.linksHeading === 'string' ? raw.linksHeading : defaults.linksHeading,
    socialLinks,
    footerNote: typeof raw.footerNote === 'string' ? raw.footerNote : defaults.footerNote,
  };
}

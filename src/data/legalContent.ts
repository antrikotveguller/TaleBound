import {LEGAL_DOCUMENTS_INTL} from './legalTranslations';

export type LegalTabId =
  | 'terms'
  | 'disclaimer'
  | 'privacy-security'
  | 'general-contact';

export type LegalBlock =
  | {kind: 'paragraph'; text: string; italic?: boolean}
  | {kind: 'bullets'; items: string[]}
  | {kind: 'ordered'; items: string[]}
  | {kind: 'table'; headers: string[]; rows: string[][]};

export interface LegalSubsection {
  id: string;
  heading?: string;
  blocks: LegalBlock[];
}

export interface LegalPart {
  id: string;
  number: string;
  title: string;
  subsections: LegalSubsection[];
}

export interface LegalTabSection {
  id: LegalTabId;
  badge: string;
  parts: LegalPart[];
}

export const LEGAL_METADATA = {
  documentTitle: 'TaleBound — Kullanım Şartları, Fikri Mülkiyet, Gizlilik ve Güvenlik Politikası',
  lastUpdatedDate: '18 Aralık 2026',
  effectiveDate: '18 Aralık 2026',
  owner: 'Arif Kılıç — Geliştirici',
  email: 'Antrikotveguller@gmail.com',
  website: 'https://antrikotveguller.itch.io/',
  jurisdiction: 'İstanbul, Türkiye',
} as const;

export const LEGAL_PREAMBLE: string[] = [
  'Bu belge; tarayıcı tabanlı görsel roman ve hikâye anlatıcılığı oyun motoru olan **TaleBound** ("Uygulama") yazılımının kullanım şartlarını, fikri mülkiyet haklarını, ticari satış yasaklarını, kapsamlı sorumluluk reddini, gizlilik ilkelerini ve güvenlik mimarisini düzenler.',
  'Uygulamayı açarak, kullanarak, proje oluşturarak veya dışa aktarma (export) işlevlerinden yararlanarak bu belgedeki tüm hükümleri kabul etmiş sayılırsınız. Bu şartları kabul etmiyorsanız Uygulamayı kullanmayınız.',
];

export const LEGAL_TAB_SECTIONS: LegalTabSection[] = [
  {
    id: 'terms',
    badge: 'Bölüm 1',
    parts: [
      {
        id: 'part-1',
        number: '01',
        title: 'BÖLÜM 1 — KULLANIM ŞARTLARI VE LİSANS',
        subsections: [
          {
            id: '1-1',
            heading: '1.1. Taraflar ve Kapsam',
            blocks: [
              {
                kind: 'paragraph',
                text: 'İşbu şartlar, Uygulamanın tek hak sahibi olan Arif Kılıç — Geliştirici ("Geliştirici") ile Uygulamaya erişen veya Uygulamayı kullanan her türlü gerçek veya tüzel kişi ("Kullanıcı") arasındaki hukuki çerçeveyi belirler.',
              },
            ],
          },
          {
            id: '1-2',
            heading: '1.2. Uygulama Üzerindeki Haklar (Münhasıran Geliştiriciye Aittir)',
            blocks: [
              {
                kind: 'paragraph',
                text: "TaleBound'un aşağıda sayılan tüm unsurları münhasıran Geliştiriciye aittir ve ulusal/uluslararası telif hakkı, marka ve fikri mülkiyet mevzuatı kapsamında korunmaktadır:",
              },
              {
                kind: 'bullets',
                items: [
                  'Kaynak kodları, mimarisi, algoritmaları ve derlenmiş çıktıları',
                  'Dışa aktarma (HTML / ZIP) ve görsel işleme (dither / efekt) motorları',
                  'Kullanıcı arayüzü (UI) tasarımı, kullanıcı deneyimi (UX) akışı, renk paletleri, düzenler ve ikonografi',
                  'Uygulama adı (**TaleBound**), logosu, açılış (splash) görseli, tanıtım materyalleri ve rehber/dokümantasyon metinleri',
                ],
              },
              {
                kind: 'paragraph',
                text: 'Kullanıcıya bu belge ile yalnızca **Uygulamayı kişisel veya yaratıcı içerik üretimi amacıyla tarayıcı üzerinden kullanmaya yönelik, devredilemez, münhasır olmayan ve geri alınabilir sınırlı bir kullanım hakkı** tanınır. Bu hak, Uygulamanın mülkiyetini veya herhangi bir kaynak kod lisansını devretmez.',
              },
            ],
          },
          {
            id: '1-3',
            heading: '1.3. Ticari Satış, Yeniden Dağıtım ve Kopyalama Yasağı',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Uygulamanın **satılması, kiralanması, ücretli erişime sunulması veya ticari olarak yeniden dağıtılması kesinlikle yasaktır.** Uygulamayı yalnızca Geliştirici satabilir, lisanslayabilir veya ücretli sürümlerini yayınlayabilir.',
              },
              {
                kind: 'paragraph',
                text: 'Kullanıcı özellikle aşağıdaki eylemleri **yapamaz**:',
              },
              {
                kind: 'bullets',
                items: [
                  "TaleBound'u veya bir kopyasını parayla satmak, kiralamak, alt lisanslamak veya herhangi bir abonelik/ücret karşılığında üçüncü kişilere sunmak",
                  'Uygulamanın kaynak kodunu veya derlenmiş paketini Geliştiricinin yazılı izni olmadan yeniden paketlemek, başka bir isim/marka altında yayınlamak ("clone" / "white-label") veya halka açık/özel depolarda Uygulamanın kendisini dağıtmak',
                  'Uygulamayı tersine mühendislik (reverse engineering), kaynak koda dönüştürme (decompile) veya lisans/marka/telif bildirimlerini (ör. Geliştiriciye ait marka/intro unsurlarını) kaldırmaya yönelik müdahalelere tabi tutmak (emredici hukuk kurallarının izin verdiği istisnalar saklıdır)',
                  'TaleBound adını veya logosunu Geliştiricinin onayı olmaksızın kendi ürün veya hizmetini resmi olarak destekliyormuş gibi tanıtmak',
                ],
              },
            ],
          },
          {
            id: '1-4',
            heading: '1.4. Kullanıcı Tarafından Üretilen Oyunlar ve İçerikler (Haklar Üreticiye Aittir)',
            blocks: [
              {
                kind: 'paragraph',
                text: "TaleBound'un amacı, kullanıcıların kendi özgün eserlerini üretmesidir. Bu kapsamda:",
              },
              {
                kind: 'bullets',
                items: [
                  'Kullanıcının Uygulama içinde oluşturduğu **hikâye, diyalog, senaryo, karakter tasarımı, görsel, müzik, ses efekti, çeviri, proje dosyaları ve dışa aktarılan oyunların (HTML / ZIP) tüm fikri mülkiyet ve telif hakları münhasıran ilgili Kullanıcıya (üreticiye) aittir.**',
                  'Geliştirici, Kullanıcının ürettiği oyunlar veya projeler üzerinde herhangi bir mülkiyet, telif veya pay hakkı iddia etmez.',
                  'Kullanıcı, kendi ürettiği ve dışa aktardığı oyunları özgürce paylaşabilir, yayınlayabilir veya **ticari olarak satabilir** (kullandığı üçüncü taraf görsel, müzik, yazı tipi vb. varlıkların lisans hakları tamamen Kullanıcının sorumluluğundadır).',
                  '**Önemli Ayrım:** Yukarıdaki hak yalnızca Kullanıcının ürettiği **oyun/içerik** için geçerlidir; **TaleBound editörünün kendisinin** satılması veya yeniden dağıtılması yasağını değiştirmez.',
                ],
              },
            ],
          },
          {
            id: '1-5',
            heading: '1.5. Yasaklanan Kullanımlar ve Kabul Edilebilir İçerik Kuralları',
            blocks: [
              {
                kind: 'paragraph',
                text: "Kullanıcı, TaleBound'u ve TaleBound ile ürettiği oyunları yürürlükteki yasalara ve genel hukuk ilkelerine aykırı şekilde kullanamaz. Kullanıcı aşağıdakileri yapmayacağını taahhüt eder:",
              },
              {
                kind: 'bullets',
                items: [
                  'Yasa dışı, suç teşkil eden, şiddeti/nefreti/ayrımcılığı teşvik eden veya üçüncü kişilerin güvenliğini tehdit eden içerik üretmek',
                  'Çocukların cinsel istismarı veya sömürüsü ile ilgili herhangi bir materyal barındırmak ya da üretmek',
                  'Başkasına ait telif hakkı, marka, kişilik hakkı, mahremiyet veya ticari sırları izinsiz kullanmak',
                  'Kötü amaçlı yazılım (malware), zararlı betik, kimlik avı (phishing) aracı veya üçüncü kişilerin cihazlarına zarar verebilecek bileşenler dağıtmak',
                  'Uygulamanın güvenlik doğrulamalarını (MIME türü, dosya şeması veya boyut kontrolleri gibi) aşmaya çalışmak',
                ],
              },
            ],
          },
          {
            id: '1-6',
            heading: '1.6. Üçüncü Taraf Yazı Tipleri ve Bileşenler',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'TaleBound arayüzünde ve dışa aktarılan oyunlarda Google Fonts gibi üçüncü taraf yazı tipi hizmetleri kullanılabilir. Bu yazı tipleri ilgili sağlayıcıların lisanslarına tabidir.',
                  'Dışa aktarılan oyunlarda kullanılan açık kaynak yazılım kütüphaneleri kendi lisansları kapsamında yer alır.',
                  'Kullanıcının projelerine eklediği üçüncü taraf görsel, müzik ve ses dosyalarının yasal kullanım izni tamamen Kullanıcının sorumluluğundadır.',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'disclaimer',
    badge: 'Bölüm 2',
    parts: [
      {
        id: 'part-2',
        number: '02',
        title: 'BÖLÜM 2 — KAPSAMLI SORUMLULUK REDDİ VE TAZMİNAT',
        subsections: [
          {
            id: '2-1',
            heading: '2.1. "OLDUĞU GİBİ" (AS-IS) Sunum ve Garanti Reddi',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Uygulama **"olduğu gibi" (as-is)** ve **"mevcut olduğu hâliyle" (as-available)** sunulmaktadır. Geliştirici; emredici hukuk kurallarının izin verdiği azami ölçüde, Uygulamanın:',
              },
              {
                kind: 'bullets',
                items: [
                  'Kesintisiz, hatasız veya tüm tarayıcı/cihaz kombinasyonlarında tamamen sorunsuz çalışacağına,',
                  'Her türlü özel amaca veya ticari beklentiye uygun olacağına,',
                  'Tarayıcı önbelleği temizliği, cihaz arızası, depolama kotası dolması veya üçüncü taraf eklentiler kaynaklı veri kayıplarına karşı kesin koruma sağlayacağına',
                ],
              },
              {
                kind: 'paragraph',
                text: 'dair açık veya zımni hiçbir garanti vermez. **Kullanıcıların projelerini düzenli olarak `.talebound.zip` veya `.json` yedek dosyası olarak kendi cihazlarında saklamaları önemle tavsiye edilir.**',
              },
            ],
          },
          {
            id: '2-2',
            heading: '2.2. Kullanıcı İçeriğinden Doğan Sorumluluk Reddi',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound yalnızca bir **üretim aracıdır**. Geliştirici; Kullanıcıların TaleBound kullanarak oluşturduğu, sakladığı, dışa aktardığı veya üçüncü kişilerle paylaştığı:',
              },
              {
                kind: 'bullets',
                items: [
                  'Hiçbir oyun, senaryo, metin, görsel, ses veya dosyayı önceden denetlemez, onaylamaz veya barındırmaz.',
                  'Kullanıcıların kötü amaçlı, yasa dışı, hakaret/iftira içeren, telif ihlali oluşturan veya üçüncü kişilere maddi/manevi zarar veren içerikler üretmesi hâlinde **doğrudan veya dolaylı hiçbir hukuki veya cezai sorumluluk kabul etmez.**',
                  'Dışa aktarılan oyunların oynatılması veya dağıtılması sırasında ortaya çıkabilecek her türlü uyuşmazlık, zarar veya talep yalnızca ilgili Kullanıcıya (üreticiye) aittir.',
                ],
              },
            ],
          },
          {
            id: '2-3',
            heading: '2.3. Sorumluluğun Sınırlandırılması',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Emredici kanun hükümlerinin izin verdiği en geniş ölçüde; Geliştirici, Uygulamanın kullanımından veya kullanılamamasından kaynaklanan veri kaybı, iş/kâr kaybı, itibar kaybı, dolaylı, arızi, özel veya cezai zararlardan sorumlu tutulamaz. Geliştiricinin doğrudan zararlardan dolayı herhangi bir sorumluluğu doğarsa, bu sorumluluk (uygulanabilir hukuk aksini emretmedikçe) Kullanıcının ilgili erişim için Geliştiriciye son 12 ay içinde ödediği toplam tutarla sınırlıdır (ücretsiz erişim hâlinde sıfır/sembolik asgari sınır).',
              },
            ],
          },
          {
            id: '2-4',
            heading: '2.4. Tazminat (Indemnification)',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Kullanıcı; işbu Kullanım Şartlarını ihlal etmesi, üçüncü taraf haklarını (telif, marka, gizlilik, kişilik hakları vb.) ihlal eden içerik üretmesi veya yasa dışı faaliyetleri nedeniyle Geliştiriciye yöneltilebilecek her türlü dava, iddia, para cezası, tazminat ve makul avukatlık giderini karşılamayı kabul eder.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'privacy-security',
    badge: 'Bölüm 3–4',
    parts: [
      {
        id: 'part-3',
        number: '03',
        title: 'BÖLÜM 3 — GİZLİLİK POLİTİKASI',
        subsections: [
          {
            id: '3-1',
            heading: '3.1. Yerel Öncelikli (Local-First) Veri Mimarisi',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound, **istemci tarafında (client-side) çalışan** bir uygulamadır. Standart kullanım kapsamında:',
              },
              {
                kind: 'bullets',
                items: [
                  'Projeleriniz, sahneleriniz, metinleriniz, karakterleriniz, görselleriniz ve ses dosyalarınız **Geliştiriciye ait bir sunucuya gönderilmez, yüklenmez veya uzak bir veritabanında saklanmaz.**',
                  'Tüm oyun ve medya verileri doğrudan kendi cihazınızda, tarayıcınızın **IndexedDB** depolama alanında tutulur.',
                ],
              },
            ],
          },
          {
            id: '3-2',
            heading: '3.2. Tarayıcıda Saklanan Veriler',
            blocks: [
              {
                kind: 'table',
                headers: ['Depolama Türü', 'Saklanan Veri', 'Amaç'],
                rows: [
                  [
                    '**IndexedDB**',
                    'Proje metaverileri, sahneler, metinler, görseller ve ses dosyaları (Blob)',
                    'Oyun projelerinizi cihazınızda kalıcı olarak saklamak ve düzenlemek',
                  ],
                  [
                    '**localStorage**',
                    'Seçilen arayüz teması (`talebound_ui_theme`) ve manuel arayüz dili (`talebound_manual_ui_language`)',
                    'Editör görünüm tercihlerinizi hatırlamak',
                  ],
                  [
                    '**Sekmeler Arası Senkron (`tabSync`)**',
                    'Yalnızca yerel sekme bildirim sinyalleri',
                    'Aynı tarayıcıda açık birden fazla TaleBound sekmesinin veri çakışmasını önlemek',
                  ],
                ],
              },
              {
                kind: 'paragraph',
                italic: true,
                text: 'Not: Bu verilerin tamamı yalnızca kendi tarayıcınızda bulunur ve dilediğiniz zaman tarayıcı ayarlarından veya uygulama içi "Yeni Proje Başlat" / sıfırlama seçenekleriyle silinebilir.',
              },
            ],
          },
          {
            id: '3-3',
            heading: '3.3. Dışa Aktarma, Yedekleme ve Üçüncü Taraf Hizmetler',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  '**Oyun Dışa Aktarma (HTML / ZIP) ve Yedekler (`.talebound.zip` / `.json`):** Bu dosyalar tamamen kendi tarayıcınızda oluşturulur ve doğrudan cihazınıza indirilir; Geliştirici bu dosyalara erişemez.',
                  "**Google Fonts:** TaleBound arayüzü ve (yazı tipine bağlı olarak) dışa aktarılan oyunlar, seçili yazı tiplerini yüklemek amacıyla `fonts.googleapis.com` ve `fonts.gstatic.com` adreslerine standart tarayıcı istekleri gönderebilir. Bu istekler sırasında IP adresiniz ve standart tarayıcı üst bilgileri Google'ın kendi gizlilik politikasına tabi olarak işlenebilir.",
                  '**Çerezler ve İzleme:** Uygulama kendi başına reklam çerezi, davranışsal profilleme aracı veya üçüncü taraf analitik takipçisi kullanmaz. (Uygulamanın barındırıldığı platform —ör. hosting sağlayıcısı veya mağaza— kendi temel erişim günlüklerini kendi gizlilik politikasına göre tutabilir.)',
                ],
              },
            ],
          },
          {
            id: '3-4',
            heading: '3.4. Çocukların Gizliliği',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound, bilinçli olarak 13 yaşın (veya ülkenizdeki ilgili dijital rıza yaşının) altındaki çocuklardan kişisel veri toplamaz. Veri işleme süreçleri cihaz içinde yerel olarak yürütüldüğünden Geliştiriciye herhangi bir kişisel veri aktarılmaz.',
              },
            ],
          },
          {
            id: '3-5',
            heading: '3.5. Veri Sahibi Hakları (KVKK / GDPR Bağlamında)',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Geliştirici sunucularında Kullanıcı projelerine veya kişisel verilerine ilişkin merkezi bir kayıt tutulmadığından, verileriniz üzerindeki doğrudan kontrol (görüntüleme, dışa aktarma, düzeltme ve silme) tamamen kendi tarayıcınızda sizin elinizdedir. Doğrudan iletişim (Antrikotveguller@gmail.com) yoluyla paylaştığınız e-posta veya mesajlarla ilgili her türlü başvuru, silme veya bilgi talebinizi aynı iletişim adresi üzerinden iletebilirsiniz.',
              },
            ],
          },
        ],
      },
      {
        id: 'part-4',
        number: '04',
        title: 'BÖLÜM 4 — GÜVENLİK POLİTİKASI',
        subsections: [
          {
            id: '4-1',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound, yerel çalışan bir web uygulaması olmasına rağmen kullanıcı cihazını ve verilerini korumak için aşağıdaki teknik önlemleri uygular:',
              },
              {
                kind: 'ordered',
                items: [
                  '**Çıktı Kaçışı (XSS Koruması):** Dışa aktarılan HTML/ZIP oyunlarında kullanıcı metinleri ve gömülü JSON verileri (`<`, `>`, `&`, satır ayırıcılar dahil) güvenli şekilde kaçış (escape) işleminden geçirilir.',
                  '**Güvenli Yedek İçe Aktarma:** Proje yedekleri içe aktarılırken `data:` şeması dışındaki URL\'lerden otomatik ağ isteği yapılması engellenir; yalnızca izin verilen güvenli görsel/ses MIME türleri (`image/svg+xml` gibi betik taşıyabilen türler hariç) kabul edilir ve makul dosya boyutu/sayısı sınırları uygulanır.',
                  '**Veri Kaybına Karşı Koruma:** Sekmeler arası eşzamanlı yazma çakışmalarını azaltmak için yazma kilidi, depolama kotası aşımı uyarıları (`QuotaExceededError`) ve beklenmeyen hataların tüm uygulamayı kapatmasını sınırlayan hata sınırları (`ErrorBoundary`) kullanılır.',
                  '**Kullanıcı Güvenlik Sorumluluğu:** İndirdiğiniz üçüncü taraf `.talebound.zip` veya `.json` proje dosyalarını yalnızca güvendiğiniz kaynaklardan açınız. Tarayıcınızın ve cihazınızın güncel tutulması, düzenli yedek alınması ve cihaz güvenliği Kullanıcının sorumluluğundadır.',
                  '**Güvenlik Açığı Bildirimi:** Uygulamada bir güvenlik açığı veya kritik hata tespit etmeniz hâlinde lütfen kamuya açıklamadan önce Antrikotveguller@gmail.com adresine bildirimde bulununuz.',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'general-contact',
    badge: 'Bölüm 5',
    parts: [
      {
        id: 'part-5',
        number: '05',
        title: 'BÖLÜM 5 — GENEL HÜKÜMLER',
        subsections: [
          {
            id: '5-1',
            heading: '5.1. Değişiklik Hakkı',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Geliştirici, bu Kullanım Şartları ve Gizlilik/Güvenlik Politikasını gerektiğinde güncelleyebilir. Güncellenen metin yayınlandığı veya Uygulamada erişilebilir kılındığı tarihte yürürlüğe girer. Uygulamayı güncellemeden sonra kullanmaya devam etmeniz yeni şartları kabul ettiğiniz anlamına gelir.',
              },
            ],
          },
          {
            id: '5-2',
            heading: '5.2. Bölünebilirlik',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Bu belgedeki herhangi bir hükmün yetkili bir mahkemece geçersiz veya uygulanamaz bulunması hâlinde, diğer hükümler tam olarak yürürlükte kalmaya devam eder.',
              },
            ],
          },
          {
            id: '5-3',
            heading: '5.3. Uygulanacak Hukuk ve Yetki',
            blocks: [
              {
                kind: 'paragraph',
                text: 'İşbu belge Türkiye Cumhuriyeti hukukuna tabidir. Taraflar arasında doğabilecek uyuşmazlıkların çözümünde İstanbul (Çağlayan) Mahkemeleri ve İcra Daireleri yetkilidir (tüketici mevzuatından doğan emredici yetki kuralları saklıdır).',
              },
            ],
          },
          {
            id: '5-4',
            heading: '5.4. İletişim',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Bu belgeye ilişkin sorularınız, ticari lisanslama/satın alma talepleriniz veya bildirimleriniz için:',
              },
              {
                kind: 'bullets',
                items: [
                  '**Hak Sahibi / Geliştirici:** Arif Kılıç — Geliştirici',
                  '**E-posta:** Antrikotveguller@gmail.com',
                  '**Web Sitesi / Resmi Satış Kanalı:** https://antrikotveguller.itch.io/',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export interface LegalMetadata {
  readonly documentTitle: string;
  readonly lastUpdatedDate: string;
  readonly effectiveDate: string;
  readonly owner: string;
  readonly email: string;
  readonly website: string;
  readonly jurisdiction: string;
}

export interface LegalDocumentBundle {
  readonly metadata: LegalMetadata;
  readonly preamble: readonly string[];
  readonly tabSections: readonly LegalTabSection[];
}

export const LEGAL_METADATA_AZ: LegalMetadata = {
  documentTitle: 'TaleBound — İstifadə Şərtləri, Əqli Mülkiyyət, Məxfilik və Təhlükəsizlik Siyasəti',
  lastUpdatedDate: '18 dekabr 2026',
  effectiveDate: '18 dekabr 2026',
  owner: 'Arif Kılıç — Tərtibatçı',
  email: 'Antrikotveguller@gmail.com',
  website: 'https://antrikotveguller.itch.io/',
  jurisdiction: 'İstanbul, Türkiyə',
};

export const LEGAL_PREAMBLE_AZ: readonly string[] = [
  'Bu sənəd brauzer əsaslı vizual roman və hekayəçilik oyun mühərriki olan **TaleBound** ("Tətbiq") proqram təminatının istifadə şərtlərini, əqli mülkiyyət hüquqlarını, kommersiya satış qadağalarını, geniş məsuliyyətdən imtina müddəalarını, məxfilik prinsiplərini və təhlükəsizlik arxitekturasını tənzimləyir.',
  'Tətbiqi açmaqla, istifadə etməklə, layihə yaratmaqla və ya ixrac (export) funksiyalarından yararlanmaqla bu sənəddəki bütün müddəaları qəbul etmiş sayılırsınız. Bu şərtlərlə razılaşmırsınızsa, Tətbiqdən istifadə etməyin.',
];

export const LEGAL_TAB_SECTIONS_AZ: LegalTabSection[] = [
  {
    id: 'terms',
    badge: 'Bölmə 1',
    parts: [
      {
        id: 'part-1',
        number: '01',
        title: 'BÖLMƏ 1 — İSTİFADƏ ŞƏRTLƏRİ VƏ LİSENZİYA',
        subsections: [
          {
            id: '1-1',
            heading: '1.1. Tərəflər və Əhatə Dairəsi',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Bu şərtlər Tətbiqin yeganə hüquq sahibi olan Arif Kılıç — Tərtibatçı ("Tərtibatçı") ilə Tətbiqə daxil olan və ya Tətbiqdən istifadə edən hər hansı fiziki və ya hüquqi şəxs ("İstifadəçi") arasındakı hüquqi çərçivəni müəyyən edir.',
              },
            ],
          },
          {
            id: '1-2',
            heading: '1.2. Tətbiq Üzərindəki Hüquqlar (Müstəsna olaraq Tərtibatçıya Məxsusdur)',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound-un aşağıda sadalanan bütün ünsürləri müstəsna olaraq Tərtibatçıya məxsusdur və milli/beynəlxalq müəllif hüququ, əmtəə nişanı və əqli mülkiyyət qanunvericiliyi ilə qorunur:',
              },
              {
                kind: 'bullets',
                items: [
                  'Mənbə kodları, arxitekturası, alqoritmləri və tərtib edilmiş (compiled) nəticələri',
                  'İxrac (HTML / ZIP) və təsvir emalı (dither / effekt) mühərrikləri',
                  'İstifadəçi interfeysi (UI) dizaynı, istifadəçi təcrübəsi (UX) axını, rəng palitraları, düzümlər və ikonoqrafiya',
                  'Tətbiqin adı (**TaleBound**), loqosu, açılış (splash) təsviri, təqdimat materialları və bələdçi/sənədləşmə mətnləri',
                ],
              },
              {
                kind: 'paragraph',
                text: 'İstifadəçiyə bu sənəd ilə yalnız **Tətbiqdən şəxsi və ya yaradıcı məzmun istehsalı məqsədilə brauzer üzərindən istifadə etmək üçün ötürülə bilməyən, qeyri-müstəsna və geri çağırıla bilən məhdud istifadə hüququ** verilir. Bu hüquq Tətbiqin mülkiyyətini və ya hər hansı mənbə kodu lisenziyasını ötürmür.',
              },
            ],
          },
          {
            id: '1-3',
            heading: '1.3. Kommersiya Satışı, Yenidən Yayım və Surətçıxarma Qadağası',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Tətbiqin **satılması, icarəyə verilməsi, ödənişli əlçatan edilməsi və ya kommersiya məqsədilə yenidən yayılması qəti qadağandır.** Tətbiqi yalnız Tərtibatçı sata, lisenziyalaşdıra və ya ödənişli versiyalarını yayımlaya bilər.',
              },
              {
                kind: 'paragraph',
                text: 'İstifadəçi xüsusilə aşağıdakı hərəkətləri **edə bilməz**:',
              },
              {
                kind: 'bullets',
                items: [
                  'TaleBound-u və ya onun surətini pul qarşılığında satmaq, icarəyə vermək, alt-lisenziyalaşdırmaq və ya hər hansı abunə/ödəniş müqabilində üçüncü şəxslərə təqdim etmək',
                  'Tətbiqin mənbə kodunu və ya tərtib edilmiş paketini Tərtibatçının yazılı icazəsi olmadan yenidən paketləmək, başqa ad/marka altında yayımlamaq ("clone" / "white-label") və ya açıq/özəl anbarlarda Tətbiqin özünü yaymaq',
                  'Tətbiqi əks-mühəndisliyə (reverse engineering), mənbə koda çevirməyə (decompile) və ya lisenziya/marka/müəlliflik bildirişlərini (məs., Tərtibatçıya aid marka/intro ünsürlərini) silməyə yönəlmiş müdaxilələrə məruz qoymaq (məcburi hüquq normalarının icazə verdiyi istisnalar qorunur)',
                  'TaleBound adını və ya loqosunu Tərtibatçının razılığı olmadan öz məhsul və ya xidmətini rəsmi olaraq dəstəkləyirmiş kimi təqdim etmək',
                ],
              },
            ],
          },
          {
            id: '1-4',
            heading: '1.4. İstifadəçi Tərəfindən Yaradılan Oyunlar və Məzmunlar (Hüquqlar İstehsalçıya Məxsusdur)',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound-un məqsədi istifadəçilərin özünəməxsus əsərlərini yaratmasıdır. Bu çərçivədə:',
              },
              {
                kind: 'bullets',
                items: [
                  'İstifadəçinin Tətbiq daxilində yaratdığı **hekayə, dialoq, ssenari, personaj dizaynı, təsvir, musiqi, səs effekti, tərcümə, layihə faylları və ixrac edilmiş oyunların (HTML / ZIP) bütün əqli mülkiyyət və müəllif hüquqları müstəsna olaraq müvafiq İstifadəçiyə (istehsalçıya) məxsusdur.**',
                  'Tərtibatçı İstifadəçinin yaratdığı oyunlar və ya layihələr üzərində heç bir mülkiyyət, müəlliflik və ya pay hüququ iddia etmir.',
                  'İstifadəçi öz yaratdığı və ixrac etdiyi oyunları sərbəst şəkildə paylaşa, yayımlaya və ya **kommersiya məqsədilə sata bilər** (istifadə etdiyi üçüncü tərəf təsvir, musiqi, şrift və s. resursların lisenziya hüquqları tamamilə İstifadəçinin məsuliyyətindədir).',
                  '**Vacib Fərqləndirmə:** Yuxarıdakı hüquq yalnız İstifadəçinin yaratdığı **oyun/məzmun** üçün keçərlidir; **TaleBound redaktorunun özünün** satılması və ya yenidən yayılması qadağasını dəyişmir.',
                ],
              },
            ],
          },
          {
            id: '1-5',
            heading: '1.5. Qadağan Olunmuş İstifadələr və Qəbul Edilən Məzmun Qaydaları',
            blocks: [
              {
                kind: 'paragraph',
                text: 'İstifadəçi TaleBound-dan və TaleBound ilə yaratdığı oyunlardan qüvvədə olan qanunlara və ümumi hüquq prinsiplərinə zidd şəkildə istifadə edə bilməz. İstifadəçi aşağıdakıları etməyəcəyini öhdəsinə götürür:',
              },
              {
                kind: 'bullets',
                items: [
                  'Qanunsuz, cinayət tərkibli, zorakılığı/nifrəti/ayrı-seçkiliyi təşviq edən və ya üçüncü şəxslərin təhlükəsizliyini təhdid edən məzmun yaratmaq',
                  'Uşaqların cinsi istismarı və ya sui-istifadəsi ilə bağlı hər hansı material saxlamaq və ya yaratmaq',
                  'Başqasına məxsus müəllif hüququ, əmtəə nişanı, şəxsi hüquqlar, məxfilik və ya kommersiya sirlərindən icazəsiz istifadə etmək',
                  'Zərərli proqram təminatı (malware), zərərli skript, fişinq (phishing) vasitəsi və ya üçüncü şəxslərin cihazlarına zərər verə biləcək komponentlər yaymaq',
                  'Tətbiqin təhlükəsizlik yoxlamalarını (MIME növü, fayl sxemi və ya ölçü məhdudiyyətləri kimi) keçməyə cəhd etmək',
                ],
              },
            ],
          },
          {
            id: '1-6',
            heading: '1.6. Üçüncü Tərəf Şriftləri və Komponentlər',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'TaleBound interfeysində və ixrac edilmiş oyunlarda Google Fonts kimi üçüncü tərəf şrift xidmətlərindən istifadə oluna bilər. Bu şriftlər müvafiq təchizatçıların lisenziyalarına tabedir.',
                  'İxrac edilmiş oyunlarda istifadə olunan açıq mənbəli proqram kitabxanaları öz lisenziyaları çərçivəsində yer alır.',
                  'İstifadəçinin layihələrinə əlavə etdiyi üçüncü tərəf təsvir, musiqi və səs fayllarının qanuni istifadə icazəsi tamamilə İstifadəçinin məsuliyyətindədir.',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'disclaimer',
    badge: 'Bölmə 2',
    parts: [
      {
        id: 'part-2',
        number: '02',
        title: 'BÖLMƏ 2 — GENİŞ MƏSULİYYƏTDƏN İMTİNA VƏ KOMPENSASİYA',
        subsections: [
          {
            id: '2-1',
            heading: '2.1. "OLDUĞU KİMİ" (AS-IS) Təqdimat və Zəmanətdən İmtina',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Tətbiq **"olduğu kimi" (as-is)** və **"mövcud olduğu vəziyyətdə" (as-available)** təqdim olunur. Tərtibatçı məcburi hüquq normalarının icazə verdiyi ən geniş həddə Tətbiqin:',
              },
              {
                kind: 'bullets',
                items: [
                  'Fasiləsiz, xətasız və ya bütün brauzer/cihaz kombinasiyalarında tam problemsiz işləyəcəyinə,',
                  'Hər hansı xüsusi məqsədə və ya kommersiya gözləntisinə uyğun olacağına,',
                  'Brauzer keşinin təmizlənməsi, cihaz nasazlığı, yaddaş kvotasının dolması və ya üçüncü tərəf əlavələri səbəbindən baş verən məlumat itkilərinə qarşı qəti qoruma təmin edəcəyinə',
                ],
              },
              {
                kind: 'paragraph',
                text: 'dair açıq və ya dolayı heç bir zəmanət vermir. **İstifadəçilərə layihələrini müntəzəm olaraq `.talebound.zip` və ya `.json` ehtiyat nüsxə faylı kimi öz cihazlarında saxlamaq qətiyyətlə tövsiyə olunur.**',
              },
            ],
          },
          {
            id: '2-2',
            heading: '2.2. İstifadəçi Məzmunundan Doğan Məsuliyyətdən İmtina',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound yalnız bir **istehsal alətidir**. Tərtibatçı İstifadəçilərin TaleBound vasitəsilə yaratdığı, saxladığı, ixrac etdiyi və ya üçüncü şəxslərlə paylaşdığı:',
              },
              {
                kind: 'bullets',
                items: [
                  'Heç bir oyunu, ssenarini, mətni, təsviri, səsi və ya faylı əvvəlcədən yoxlamır, təsdiq etmir və ya yerləşdirmir.',
                  'İstifadəçilərin zərərli, qanunsuz, təhqir/böhtan ehtiva edən, müəllif hüququ pozuntusu yaradan və ya üçüncü şəxslərə maddi/mənəvi zərər vuran məzmunlar yaratması halında **birbaşa və ya dolayı heç bir hüquqi və ya cinayət məsuliyyəti daşımır.**',
                  'İxrac edilmiş oyunların oynanılması və ya yayılması zamanı yarana biləcək hər cür mübahisə, zərər və ya tələb yalnız müvafiq İstifadəçiyə (istehsalçıya) aiddir.',
                ],
              },
            ],
          },
          {
            id: '2-3',
            heading: '2.3. Məsuliyyətin Məhdudlaşdırılması',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Məcburi qanun müddəalarının icazə verdiyi ən geniş ölçüdə; Tərtibatçı Tətbiqdən istifadə edilməsindən və ya istifadə edilə bilməməsindən qaynaqlanan məlumat itkisi, iş/mənfəət itkisi, nüfuz itkisi, dolayı, təsadüfi, xüsusi və ya cəza xarakterli zərərlərə görə məsuliyyət daşımır. Tərtibatçının birbaşa zərərlərə görə hər hansı məsuliyyəti yaranarsa, bu məsuliyyət (tətbiq olunan hüquq əksini əmr etmədikcə) İstifadəçinin müvafiq çıxış üçün Tərtibatçıya son 12 ay ərzində ödədiyi ümumi məbləğlə məhdudlaşır (ödənişsiz istifadə halında sıfır/simvolik minimal hədd).',
              },
            ],
          },
          {
            id: '2-4',
            heading: '2.4. Zərərin Ödənilməsi (Indemnification)',
            blocks: [
              {
                kind: 'paragraph',
                text: 'İstifadəçi bu İstifadə Şərtlərini pozması, üçüncü tərəf hüquqlarını (müəllif hüququ, əmtəə nişanı, məxfilik, şəxsi hüquqlar və s.) pozan məzmun yaratması və ya qanunsuz fəaliyyətləri səbəbindən Tərtibatçıya yönəldilə biləcək hər cür iddia, tələb, cərimə, kompensasiya və ağlabatan vəkil xərclərini qarşılamağı qəbul edir.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'privacy-security',
    badge: 'Bölmə 3–4',
    parts: [
      {
        id: 'part-3',
        number: '03',
        title: 'BÖLMƏ 3 — MƏXFİLİK SİYASƏTİ',
        subsections: [
          {
            id: '3-1',
            heading: '3.1. Yerli Üstünlüklü (Local-First) Məlumat Arxitekturası',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound **müştəri tərəfində (client-side) işləyən** bir tətbiqdir. Standart istifadə çərçivəsində:',
              },
              {
                kind: 'bullets',
                items: [
                  'Layihələriniz, səhnələriniz, mətnləriniz, personajlarınız, təsvirləriniz və səs fayllarınız **Tərtibatçıya məxsus bir serverə göndərilmir, yüklənmir və uzaq verilənlər bazasında saxlanılmır.**',
                  'Bütün oyun və media məlumatları birbaşa öz cihazınızda, brauzerinizin **IndexedDB** yaddaş sahəsində saxlanılır.',
                ],
              },
            ],
          },
          {
            id: '3-2',
            heading: '3.2. Brauzerdə Saxlanılan Məlumatlar',
            blocks: [
              {
                kind: 'table',
                headers: ['Yaddaş Növü', 'Saxlanılan Məlumat', 'Məqsəd'],
                rows: [
                  [
                    '**IndexedDB**',
                    'Layihə metaməlumatları, səhnələr, mətnlər, təsvirlər və səs faylları (Blob)',
                    'Oyun layihələrinizi cihazınızda daimi olaraq saxlamaq və redaktə etmək',
                  ],
                  [
                    '**localStorage**',
                    'Seçilmiş interfeys mövzusu (`talebound_ui_theme`) və manual interfeys dili (`talebound_manual_ui_language`)',
                    'Redaktor görünüş seçimlərini yadda saxlamaq',
                  ],
                  [
                    '**Vərəqlərarası Sinxronlaşdırma (`tabSync`)**',
                    'Yalnız yerli vərəq bildiriş siqnalları',
                    'Eyni brauzerdə açıq birdən çox TaleBound vərəqi arasında məlumat toqquşmasının qarşısını almaq',
                  ],
                ],
              },
              {
                kind: 'paragraph',
                italic: true,
                text: 'Qeyd: Bu məlumatların hamısı yalnız öz brauzerinizdə yerləşir və istədiyiniz zaman brauzer parametrlərindən və ya tətbiq daxilindəki "Yeni Layihə Başlat" / sıfırlama seçimləri ilə silinə bilər.',
              },
            ],
          },
          {
            id: '3-3',
            heading: '3.3. İxrac, Ehtiyat Nüsxələmə və Üçüncü Tərəf Xidmətlər',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  '**Oyun İxracı (HTML / ZIP) və Ehtiyat Nüsxələr (`.talebound.zip` / `.json`):** Bu fayllar tamamilə öz brauzerinizdə yaradılır və birbaşa cihazınıza endirilir; Tərtibatçı bu fayllara çıxış əldə edə bilməz.',
                  '**Google Fonts:** TaleBound interfeysi və (şriftdən asılı olaraq) ixrac edilmiş oyunlar seçilmiş şriftləri yükləmək üçün `fonts.googleapis.com` və `fonts.gstatic.com` ünvanlarına standart brauzer sorğuları göndərə bilər. Bu sorğular zamanı IP ünvanınız və standart brauzer başlıqları Google-un öz məxfilik siyasətinə uyğun olaraq emal oluna bilər.',
                  '**Çərəzlər və İzləmə:** Tətbiq özü reklam çərəzləri, davranış profilləmə alətləri və ya üçüncü tərəf analitika izləyiciləri istifadə etmir. (Tətbiqin yerləşdirildiyi platforma — məs., hostinq təminatçısı və ya mağaza — öz əsas giriş jurnallarını öz məxfilik siyasətinə əsasən saxlaya bilər.)',
                ],
              },
            ],
          },
          {
            id: '3-4',
            heading: '3.4. Uşaqların Məxfiliyi',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound bilərəkdən 13 yaşdan (və ya ölkənizdəki müvafiq rəqəmsal razılıq yaşından) kiçik uşaqlardan şəxsi məlumat toplamır. Məlumat emalı prosesləri cihaz daxilində yerli olaraq icra edildiyindən Tərtibatçıya heç bir şəxsi məlumat ötürülmür.',
              },
            ],
          },
          {
            id: '3-5',
            heading: '3.5. Məlumat Sahibinin Hüquqları (KVKK / GDPR Kontekstində)',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Tərtibatçı serverlərində İstifadəçi layihələrinə və ya şəxsi məlumatlarına dair mərkəzləşdirilmiş qeydiyyat aparılmadığından, məlumatlarınız üzərində birbaşa nəzarət (baxış, ixrac, düzəliş və silinmə) tamamilə öz brauzerinizdə sizin əlinizdədir. Birbaşa əlaqə (Antrikotveguller@gmail.com) vasitəsilə paylaşdığınız e-poçt və ya mesajlarla bağlı bütün müraciət, silinmə və ya məlumat tələblərinizi eyni əlaqə ünvanı üzərindən göndərə bilərsiniz.',
              },
            ],
          },
        ],
      },
      {
        id: 'part-4',
        number: '04',
        title: 'BÖLMƏ 4 — TƏHLÜKƏSİZLİK SİYASƏTİ',
        subsections: [
          {
            id: '4-1',
            blocks: [
              {
                kind: 'paragraph',
                text: 'TaleBound yerli işləyən veb tətbiq olmasına baxmayaraq istifadəçi cihazını və məlumatlarını qorumaq üçün aşağıdakı texniki tədbirləri tətbiq edir:',
              },
              {
                kind: 'ordered',
                items: [
                  '**Çıxışın Təhlükəsiz Kodlaşdırılması (XSS Qorunması):** İxrac edilmiş HTML/ZIP oyunlarında istifadəçi mətnləri və daxili JSON məlumatları (`<`, `>`, `&`, sətir ayırıcıları daxil olmaqla) təhlükəsiz şəkildə ekranlaşdırılır (escape).',
                  '**Təhlükəsiz Ehtiyat İdxalı:** Layihə ehtiyat nüsxələri idxal edilərkən `data:` sxemindən kənar URL-lərdən avtomatik şəbəkə sorğularının aparılması bloklanır; yalnız icazə verilən təhlükəsiz təsvir/səs MIME növləri (`image/svg+xml` kimi skript daşıya bilən növlər istisna olmaqla) qəbul edilir və ağlabatan fayl ölçüsü/sayı məhdudiyyətləri tətbiq olunur.',
                  '**Məlumat İtkisinə Qarşı Qoruma:** Vərəqlərarası paralel yazma toqquşmalarını azaltmaq üçün yazma kilidi, yaddaş kvotası aşımı xəbərdarlıqları (`QuotaExceededError`) və gözlənilməz xətaların bütün tətbiqi dayandırmasını məhdudlaşdıran xəta sərhədləri (`ErrorBoundary`) istifadə olunur.',
                  '**İstifadəçi Təhlükəsizlik Məsuliyyəti:** Endirdiyiniz üçüncü tərəf `.talebound.zip` və ya `.json` layihə fayllarını yalnız etibar etdiyiniz mənbələrdən açın. Brauzerinizin və cihazınızın daim yenilənməsi, müntəzəm ehtiyat nüsxələrinin çıxarılması və cihaz təhlükəsizliyi İstifadəçinin məsuliyyətindədir.',
                  '**Təhlükəsizlik Boşluğu Bildirişi:** Tətbiqdə təhlükəsizlik boşluğu və ya kritik xəta aşkar etdiyiniz təqdirdə, xahiş edirik ictimaiyyətə açıqlamazdan əvvəl Antrikotveguller@gmail.com ünvanına məlumat verin.',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'general-contact',
    badge: 'Bölmə 5',
    parts: [
      {
        id: 'part-5',
        number: '05',
        title: 'BÖLMƏ 5 — ÜMUMİ MÜDDƏALAR',
        subsections: [
          {
            id: '5-1',
            heading: '5.1. Dəyişiklik Hüququ',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Tərtibatçı bu İstifadə Şərtlərini və Məxfilik/Təhlükəsizlik Siyasətini zərurət yarandıqda yeniləyə bilər. Yenilənmiş mətn dərc olunduğu və ya Tətbiqdə əlçatan edildiyi tarixdən qüvvəyə minir. Yeniləmədən sonra Tətbiqdən istifadəyə davam etməyiniz yeni şərtləri qəbul etdiyiniz anlamına gəlir.',
              },
            ],
          },
          {
            id: '5-2',
            heading: '5.2. Bölünəbilirlik',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Bu sənəddəki hər hansı bir müddəanın səlahiyyətli məhkəmə tərəfindən etibarsız və ya icraolunmaz hesab edilməsi halında, digər müddəalar tam qüvvədə qalmağa davam edir.',
              },
            ],
          },
          {
            id: '5-3',
            heading: '5.3. Tətbiq Olunan Hüquq və Səlahiyyət',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Bu sənəd Türkiyə Respublikasının qanunvericiliyinə tabedir. Tərəflər arasında yarana biləcək mübahisələrin həllində İstanbul (Çağlayan) Məhkəmələri və İcra Dairələri səlahiyyətlidir (istehlakçı qanunvericiliyindən irəli gələn məcburi səlahiyyət qaydaları qorunur).',
              },
            ],
          },
          {
            id: '5-4',
            heading: '5.4. Əlaqə',
            blocks: [
              {
                kind: 'paragraph',
                text: 'Bu sənədlə bağlı suallarınız, kommersiya lisenziyalaşdırılması/satınalma sorğularınız və ya bildirişləriniz üçün:',
              },
              {
                kind: 'bullets',
                items: [
                  '**Hüquq Sahibi / Tərtibatçı:** Arif Kılıç — Tərtibatçı',
                  '**E-poçt:** Antrikotveguller@gmail.com',
                  '**Veb-sayt / Rəsmi Satış Kanalı:** https://antrikotveguller.itch.io/',
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export function getLegalDocument(lang?: string): LegalDocumentBundle {
  const clean = typeof lang === 'string' ? lang.trim().toLowerCase() : 'tr';
  if (clean === 'az' || clean.startsWith('az-latn') || clean === 'az-az') {
    return {
      metadata: LEGAL_METADATA_AZ,
      preamble: LEGAL_PREAMBLE_AZ,
      tabSections: LEGAL_TAB_SECTIONS_AZ,
    };
  }
  const base = clean.split(/[-_]/)[0];
  if (base === 'en' || base === 'es' || base === 'fr' || base === 'ja' || base === 'ru') {
    return LEGAL_DOCUMENTS_INTL[base];
  }
  return {
    metadata: LEGAL_METADATA,
    preamble: LEGAL_PREAMBLE,
    tabSections: LEGAL_TAB_SECTIONS,
  };
}

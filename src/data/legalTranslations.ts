import type {LegalDocumentBundle} from './legalContent';

export const LEGAL_DOCUMENTS_INTL: Record<'en' | 'es' | 'fr' | 'ja' | 'ru', LegalDocumentBundle> = {
  en: {
    metadata: {
      documentTitle: 'TaleBound — Terms of Use, Intellectual Property, Privacy & Security Policy',
      lastUpdatedDate: 'December 18, 2026',
      effectiveDate: 'December 18, 2026',
      owner: 'Arif Kılıç — Developer',
      email: 'Antrikotveguller@gmail.com',
      website: 'https://antrikotveguller.itch.io/',
      jurisdiction: 'Istanbul, Turkey',
    },
    preamble: [
      'This document governs the terms of use, intellectual property rights, prohibition on commercial resale, comprehensive disclaimers, privacy principles, and security architecture of **TaleBound** ("the Application"), a browser-based visual novel and interactive storytelling game engine.',
      'By opening, using, creating a project in, or utilizing the export features of the Application, you agree to all provisions in this document. If you do not agree to these terms, do not use the Application.',
    ],
    tabSections: [
      {
        id: 'terms',
        badge: 'Part 1',
        parts: [
          {
            id: 'part-1',
            number: '01',
            title: 'PART 1 — TERMS OF USE & LICENSE',
            subsections: [
              {
                id: '1-1',
                heading: '1.1. Parties and Scope',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'These terms establish the legal framework between Arif Kılıç — Developer ("Developer"), the sole rightsholder of the Application, and any individual or legal entity accessing or using the Application ("User").',
                  },
                ],
              },
              {
                id: '1-2',
                heading: '1.2. Rights to the Application (Exclusively Owned by the Developer)',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'All elements of TaleBound listed below belong exclusively to the Developer and are protected under national and international copyright, trademark, and intellectual property laws:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Source code, software architecture, algorithms, and compiled outputs',
                      'Export engines (HTML / ZIP / PWA) and image-processing engines (dither / visual effects)',
                      'User interface (UI) design, user experience (UX) flows, color palettes, layouts, and iconography',
                      'The **TaleBound** name, logo, splash visual, promotional assets, and guide/documentation copy',
                    ],
                  },
                  {
                    kind: 'paragraph',
                    text: 'Under this document, the User is granted only a **non-transferable, non-exclusive, revocable limited right to use the Application in a web browser for personal or creative authoring purposes**. This right does not transfer ownership of the Application or grant any source-code license.',
                  },
                ],
              },
              {
                id: '1-3',
                heading: '1.3. Prohibition on Commercial Sale, Redistribution, and Cloning',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: '**Selling, renting, offering paid access to, or commercially redistributing the Application itself is strictly prohibited.** Only the Developer may sell, license, or publish paid editions of the Application.',
                  },
                  {
                    kind: 'paragraph',
                    text: 'In particular, the User **must not**:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Sell, rent, sublicense, or offer TaleBound or any copy of it to third parties for money, subscriptions, or fees',
                      'Repackage the Application source code or compiled build without written Developer consent, publish it under another name/brand ("clone" / "white-label"), or redistribute the Application itself in public or private repositories',
                      'Reverse-engineer, decompile, or attempt to strip license, brand, or copyright notices (such as Developer brand/intro assets), except where expressly permitted by mandatory law',
                      'Use the TaleBound name or logo to imply official Developer endorsement of your own product or service without permission',
                    ],
                  },
                ],
              },
              {
                id: '1-4',
                heading: '1.4. User-Created Games & Content (Rights Belong to the Creator)',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'TaleBound is built for creators to produce their own original works. Accordingly:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      '**All intellectual property and copyright in stories, dialogue, scripts, character designs, visuals, music, sound effects, translations, project files, and exported games (HTML / ZIP / PWA) created by the User belong exclusively to that User (the creator).**',
                      'The Developer claims no ownership, copyright, or revenue share in User-created games or projects.',
                      'The User may freely share, publish, or **commercially sell** games they created and exported (licensing of any third-party visuals, music, or fonts included by the User remains solely the User’s responsibility).',
                      '**Important Distinction:** The rights above apply solely to the **games and content** authored by the User; they do not alter the prohibition on selling or redistributing **the TaleBound editor itself**.',
                    ],
                  },
                ],
              },
              {
                id: '1-5',
                heading: '1.5. Prohibited Uses & Acceptable Content Rules',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'The User may not use TaleBound or games produced with TaleBound in violation of applicable laws or general legal principles. The User agrees not to:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Create illegal content or content that promotes violence, hatred, discrimination, or threatens the safety of others',
                      'Host or generate any material involving child sexual abuse or exploitation',
                      'Use third-party copyrights, trademarks, publicity rights, privacy rights, or trade secrets without authorization',
                      'Distribute malware, malicious scripts, phishing tools, or components capable of harming third-party devices',
                      'Attempt to bypass the Application’s security validations (such as MIME checks, schema validation, or size limits)',
                    ],
                  },
                ],
              },
              {
                id: '1-6',
                heading: '1.6. Third-Party Fonts & Open-Source Components',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'The TaleBound studio UI and exported games may optionally load third-party font services such as Google Fonts, which remain subject to their respective provider licenses.',
                      'Open-source software libraries used in the studio or exported games remain governed by their respective licenses.',
                      'Obtaining legal permission for any third-party images, music, or audio added to a project is solely the User’s responsibility.',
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
        badge: 'Part 2',
        parts: [
          {
            id: 'part-2',
            number: '02',
            title: 'PART 2 — DISCLAIMER OF WARRANTIES & INDEMNIFICATION',
            subsections: [
              {
                id: '2-1',
                heading: '2.1. "AS-IS" Provision & No Warranty',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'The Application is provided **"as-is"** and **"as-available"**. To the maximum extent permitted by mandatory law, the Developer makes no express or implied warranty that the Application will:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Operate uninterrupted, error-free, or identically across every browser/device combination',
                      'Be fit for any particular purpose or commercial expectation',
                      'Guarantee absolute protection against data loss caused by browser cache clearing, hardware failure, storage quota exhaustion, or third-party extensions',
                    ],
                  },
                  {
                    kind: 'paragraph',
                    text: '**Users are strongly advised to regularly save project backups as `.talebound.zip` or `.json` files on their own devices.**',
                  },
                ],
              },
              {
                id: '2-2',
                heading: '2.2. Disclaimer Regarding User Content',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'TaleBound is strictly an **authoring tool**. For any games, scripts, text, images, audio, or files created, stored, exported, or shared by Users:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'The Developer does not pre-screen, endorse, or host User-created content.',
                      'The Developer accepts **no direct or indirect civil or criminal liability** if Users produce malicious, unlawful, defamatory, infringing, or harmful material.',
                      'Any dispute, claim, or damage arising from playing or distributing exported games rests solely with the authoring User.',
                    ],
                  },
                ],
              },
              {
                id: '2-3',
                heading: '2.3. Limitation of Liability',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'To the fullest extent permitted by applicable law, the Developer shall not be liable for any loss of data, loss of profits or business, reputational harm, or indirect, incidental, special, or punitive damages arising out of the use or inability to use the Application. Where liability for direct damages cannot be excluded, it shall be capped (unless mandatory law states otherwise) at the total amount paid by the User to the Developer in the preceding 12 months for the relevant access (or zero / symbolic minimum for free access).',
                  },
                ],
              },
              {
                id: '2-4',
                heading: '2.4. Indemnification',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'The User agrees to indemnify and hold the Developer harmless against any claims, lawsuits, fines, damages, and reasonable legal fees arising from the User’s breach of these Terms, infringement of third-party rights (copyright, trademark, privacy, personality rights), or unlawful conduct.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'privacy-security',
        badge: 'Parts 3–4',
        parts: [
          {
            id: 'part-3',
            number: '03',
            title: 'PART 3 — PRIVACY POLICY',
            subsections: [
              {
                id: '3-1',
                heading: '3.1. Local-First Data Architecture',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'TaleBound is a **client-side** web application. During normal operation:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Your projects, scenes, scripts, characters, images, and audio files are **not uploaded to, processed by, or stored on any Developer server or remote database.**',
                      'All project and media data stays directly on your device inside your browser’s **IndexedDB** storage.',
                    ],
                  },
                ],
              },
              {
                id: '3-2',
                heading: '3.2. Data Stored in Your Browser',
                blocks: [
                  {
                    kind: 'table',
                    headers: ['Storage Type', 'Stored Data', 'Purpose'],
                    rows: [
                      [
                        '**IndexedDB**',
                        'Project metadata, scenes, dialogue text, images, and audio blobs',
                        'Persist and edit your game projects locally on your device',
                      ],
                      [
                        '**localStorage**',
                        'Selected UI theme (`talebound_ui_theme`) and manual UI language (`talebound_manual_ui_language`)',
                        'Remember your studio workspace preferences',
                      ],
                      [
                        '**Cross-Tab Sync (`tabSync`)**',
                        'Local browser tab broadcast signals only',
                        'Prevent write conflicts across multiple open TaleBound tabs in the same browser',
                      ],
                    ],
                  },
                  {
                    kind: 'paragraph',
                    italic: true,
                    text: 'Note: All of this data resides solely in your browser and can be deleted at any time via browser settings or the in-app "New Project" / reset actions.',
                  },
                ],
              },
              {
                id: '3-3',
                heading: '3.3. Exports, Backups & Third-Party Services',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '**Game Exports (HTML / ZIP / PWA) & Backups (`.talebound.zip` / `.json`):** Generated entirely in your browser and saved directly to your device; the Developer has no access to them.',
                      '**Google Fonts:** Unless strict offline font mode is enabled, TaleBound and exported games may issue standard browser requests to `fonts.googleapis.com` and `fonts.gstatic.com` to load selected typography, subject to Google’s privacy policy.',
                      '**Cookies & Tracking:** The Application does not use advertising cookies, behavioral profiling, or third-party analytics trackers. Hosting platforms or storefronts may retain standard access logs under their own privacy policies.',
                    ],
                  },
                ],
              },
              {
                id: '3-4',
                heading: '3.4. Children’s Privacy',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'TaleBound does not knowingly collect personal data from children under 13 (or the applicable age of digital consent in your jurisdiction). Because data processing runs locally on your device, no personal data is transmitted to the Developer.',
                  },
                ],
              },
              {
                id: '3-5',
                heading: '3.5. Data Subject Rights (GDPR / KVKK)',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Because no central registry of User projects or personal records is stored on Developer servers, direct control over viewing, exporting, correcting, and deleting your project data rests entirely with you in your browser. For any emails or direct correspondence sent to Antrikotveguller@gmail.com, you may submit access or deletion requests to the same address.',
                  },
                ],
              },
            ],
          },
          {
            id: 'part-4',
            number: '04',
            title: 'PART 4 — SECURITY POLICY',
            subsections: [
              {
                id: '4-1',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Although TaleBound runs locally, it enforces the following technical safeguards to protect your device and data:',
                  },
                  {
                    kind: 'ordered',
                    items: [
                      '**Output Escaping (XSS Protection):** User text and embedded JSON payloads in exported HTML/ZIP/PWA games (including `<`, `>`, `&`, and line separators) are safely escaped.',
                      '**Safe Backup & Media Imports:** Importing backups blocks automatic network fetches outside safe data schemes, verifies binary file signatures, rejects script-bearing image types such as `image/svg+xml`, strips EXIF/GPS/XMP metadata losslessly where supported, and enforces size/count limits.',
                      '**Data-Loss Safeguards:** Cross-tab write locking, quota-exceeded warnings (`QuotaExceededError`), and scoped `ErrorBoundary` isolation reduce accidental data corruption.',
                      '**User Security Responsibility:** Open third-party `.talebound.zip` or `.json` files only from trusted sources. Keeping your browser updated and maintaining regular backups remains the User’s responsibility.',
                      '**Vulnerability Disclosure:** If you discover a security vulnerability or critical bug, please report it responsibly to Antrikotveguller@gmail.com prior to public disclosure.',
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
        badge: 'Part 5',
        parts: [
          {
            id: 'part-5',
            number: '05',
            title: 'PART 5 — GENERAL PROVISIONS',
            subsections: [
              {
                id: '5-1',
                heading: '5.1. Right to Amend',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'The Developer may update these Terms of Use and Privacy/Security Policy when necessary. Updated terms take effect upon publication or availability inside the Application. Continued use after an update constitutes acceptance of the revised terms.',
                  },
                ],
              },
              {
                id: '5-2',
                heading: '5.2. Severability',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'If any provision of this document is held invalid or unenforceable by a competent court, the remaining provisions shall remain in full force and effect.',
                  },
                ],
              },
              {
                id: '5-3',
                heading: '5.3. Governing Law & Jurisdiction',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'This document is governed by the laws of the Republic of Turkey. The Courts and Enforcement Offices of Istanbul (Çağlayan) have jurisdiction over disputes arising hereunder, without prejudice to mandatory consumer-protection forum rules.',
                  },
                ],
              },
              {
                id: '5-4',
                heading: '5.4. Contact',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'For questions, licensing inquiries, or legal/security notices:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      '**Rightsholder / Developer:** Arif Kılıç — Developer',
                      '**Email:** Antrikotveguller@gmail.com',
                      '**Website / Official Channel:** https://antrikotveguller.itch.io/',
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  es: {
    metadata: {
      documentTitle: 'TaleBound — Condiciones de Uso, Propiedad Intelectual, Privacidad y Seguridad',
      lastUpdatedDate: '18 de diciembre de 2026',
      effectiveDate: '18 de diciembre de 2026',
      owner: 'Arif Kılıç — Desarrollador',
      email: 'Antrikotveguller@gmail.com',
      website: 'https://antrikotveguller.itch.io/',
      jurisdiction: 'Estambul, Turquía',
    },
    preamble: [
      'Este documento regula las condiciones de uso, derechos de propiedad intelectual, prohibición de reventa comercial, exención de responsabilidad, principios de privacidad y arquitectura de seguridad de **TaleBound** ("la Aplicación"), motor de novelas visuales basado en navegador.',
      'Al abrir, usar, crear proyectos o utilizar las funciones de exportación de la Aplicación, aceptas todas las disposiciones de este documento. Si no estás de acuerdo, no utilices la Aplicación.',
    ],
    tabSections: [
      {
        id: 'terms',
        badge: 'Parte 1',
        parts: [
          {
            id: 'part-1',
            number: '01',
            title: 'PARTE 1 — CONDICIONES DE USO Y LICENCIA',
            subsections: [
              {
                id: '1-1',
                heading: '1.1. Partes y Alcance',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Estas condiciones regulan la relación jurídica entre Arif Kılıç — Desarrollador ("Desarrollador"), titular único de los derechos de la Aplicación, y cualquier persona física o jurídica que acceda o utilice la Aplicación ("Usuario").',
                  },
                ],
              },
              {
                id: '1-2',
                heading: '1.2. Derechos sobre la Aplicación (Exclusivos del Desarrollador)',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Todos los elementos de TaleBound pertenecen exclusivamente al Desarrollador y están protegidos por la legislación de derechos de autor y propiedad intelectual:',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Código fuente, arquitectura, algoritmos y salidas compiladas',
                      'Motores de exportación (HTML / ZIP / PWA) y procesamiento de imagen (dither / efectos)',
                      'Diseño de interfaz (UI), experiencia de usuario (UX), paletas de color e iconografía',
                      'El nombre **TaleBound**, logotipo, pantalla de inicio, materiales promocionales y guías',
                    ],
                  },
                  {
                    kind: 'paragraph',
                    text: 'Se concede al Usuario únicamente un derecho **no transferible, no exclusivo y revocable** para utilizar la Aplicación en navegador con fines personales o creativos, sin ceder propiedad ni licencia de código fuente.',
                  },
                ],
              },
              {
                id: '1-3',
                heading: '1.3. Prohibición de Venta Comercial, Redistribución y Copia',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: '**Queda estrictamente prohibido vender, alquilar, cobrar acceso o redistribuir comercialmente la Aplicación.** Solo el Desarrollador puede vender o licenciar ediciones comerciales.',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      'Vender, alquilar, sublicenciar u ofrecer TaleBound o una copia mediante pago o suscripción',
                      'Reempaquetar o redistribuir el código o compilación bajo otro nombre o marca ("clon" / "marca blanca") sin permiso escrito',
                      'Realizar ingeniería inversa, descompilar o eliminar avisos de marca, intro o derechos de autor',
                      'Usar el nombre o logotipo de TaleBound sugiriendo respaldo oficial sin autorización',
                    ],
                  },
                ],
              },
              {
                id: '1-4',
                heading: '1.4. Juegos y Contenido Creado por el Usuario (Propiedad del Creador)',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '**Todos los derechos de autor y propiedad intelectual de las historias, diálogos, personajes, imágenes, música, traducciones y juegos exportados (HTML / ZIP / PWA) creados por el Usuario pertenecen exclusivamente al Usuario.**',
                      'El Desarrollador no reclama propiedad, derechos ni participación sobre los juegos creados por el Usuario.',
                      'El Usuario puede compartir, publicar o **vender comercialmente** sus propios juegos exportados (siendo responsable de las licencias de recursos de terceros que incluya).',
                      '**Distinción importante:** Esto aplica únicamente a las obras del Usuario; no autoriza vender ni redistribuir **el editor TaleBound**.',
                    ],
                  },
                ],
              },
              {
                id: '1-5',
                heading: '1.5. Usos Prohibidos y Contenido Aceptable',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Crear contenido ilegal o que promueva violencia, odio, discriminación o ponga en riesgo la seguridad de terceros',
                      'Alojar o generar material relacionado con explotación o abuso infantil',
                      'Usar sin permiso derechos de autor, marcas o privacidad de terceros',
                      'Distribuir malware, scripts dañinos o intentos de eludir las validaciones de seguridad de la Aplicación',
                    ],
                  },
                ],
              },
              {
                id: '1-6',
                heading: '1.6. Fuentes y Componentes de Terceros',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'La interfaz y los juegos exportados pueden emplear fuentes de Google Fonts sujetas a sus respectivas licencias.',
                      'Las bibliotecas de código abierto incluidas se rigen por sus propias licencias.',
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
        badge: 'Parte 2',
        parts: [
          {
            id: 'part-2',
            number: '02',
            title: 'PARTE 2 — EXENCIÓN DE RESPONSABILIDAD E INDEMNIZACIÓN',
            subsections: [
              {
                id: '2-1',
                heading: '2.1. Provisión "TAL CUAL" (AS-IS)',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'La Aplicación se ofrece **"tal cual"** y **"según disponibilidad"**, sin garantías de funcionamiento ininterrumpido en todos los navegadores ni protección frente a borrado de caché del dispositivo. **Se recomienda realizar copias de seguridad periódicas en `.talebound.zip` o `.json`.**',
                  },
                ],
              },
              {
                id: '2-2',
                heading: '2.2. Responsabilidad sobre Contenido del Usuario',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'TaleBound es exclusivamente una herramienta de creación. El Desarrollador no revisa ni aloja las obras de los Usuarios y no asume responsabilidad civil ni penal por contenidos o juegos distribuidos por terceros.',
                  },
                ],
              },
              {
                id: '2-3',
                heading: '2.3. Limitación de Responsabilidad',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'En la máxima medida permitida por la ley, el Desarrollador no responderá por pérdida de datos, lucro cesante ni daños indirectos. Cualquier responsabilidad directa quedará limitada al importe abonado en los últimos 12 meses (o límite simbólico mínimo en acceso gratuito).',
                  },
                ],
              },
              {
                id: '2-4',
                heading: '2.4. Indemnización',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'El Usuario acepta indemnizar al Desarrollador frente a reclamaciones, multas o costes legales derivados del incumplimiento de estas condiciones o infracción de derechos de terceros.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'privacy-security',
        badge: 'Partes 3–4',
        parts: [
          {
            id: 'part-3',
            number: '03',
            title: 'PARTE 3 — POLÍTICA DE PRIVACIDAD',
            subsections: [
              {
                id: '3-1',
                heading: '3.1. Arquitectura Local-First',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Tus proyectos, escenas, textos, imágenes y audios **no se envían ni almacenan en servidores del Desarrollador.**',
                      'Todos los datos permanecen en tu dispositivo dentro de **IndexedDB**.',
                    ],
                  },
                ],
              },
              {
                id: '3-2',
                heading: '3.2. Datos Almacenados en el Navegador',
                blocks: [
                  {
                    kind: 'table',
                    headers: ['Tipo', 'Datos Guardados', 'Finalidad'],
                    rows: [
                      ['**IndexedDB**', 'Metadatos, escenas, textos, imágenes y audios', 'Guardar y editar proyectos en tu dispositivo'],
                      ['**localStorage**', 'Tema (`talebound_ui_theme`) e idioma (`talebound_manual_ui_language`)', 'Recordar tus preferencias de editor'],
                      ['**Sincronización (`tabSync`)**', 'Señales locales entre pestañas', 'Evitar conflictos al editar en varias pestañas'],
                    ],
                  },
                ],
              },
              {
                id: '3-3',
                heading: '3.3. Exportaciones, Terceros y Privacidad Infantil',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Las exportaciones y copias se generan localmente en tu navegador.',
                      'No se utilizan cookies publicitarias ni rastreadores analíticos.',
                      'No se recopilan datos personales de menores de 13 años.',
                      'Tienes control total en tu navegador para ver, exportar o borrar tus datos; cualquier consulta enviada por correo puede solicitar su eliminación vía Antrikotveguller@gmail.com.',
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'part-4',
            number: '04',
            title: 'PARTE 4 — POLÍTICA DE SEGURIDAD',
            subsections: [
              {
                id: '4-1',
                blocks: [
                  {
                    kind: 'ordered',
                    items: [
                      '**Protección XSS:** Textos y JSON incrustados en juegos exportados se escapan de forma segura.',
                      '**Importación Segura:** Verificación de firma binaria, bloqueo de SVG/XML con scripts, limpieza EXIF/XMP cuando es compatible y límites de tamaño.',
                      '**Protección contra Pérdida de Datos:** Bloqueos entre pestañas, avisos de cuota y `ErrorBoundary`.',
                      '**Notificación de Vulnerabilidades:** Reporta fallos críticos a Antrikotveguller@gmail.com antes de divulgarlos.',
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
        badge: 'Parte 5',
        parts: [
          {
            id: 'part-5',
            number: '05',
            title: 'PARTE 5 — DISPOSICIONES GENERALES',
            subsections: [
              {
                id: '5-1',
                heading: '5.1. Modificaciones y Divisibilidad',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'El Desarrollador puede actualizar este documento cuando sea necesario. Si alguna cláusula resultara inválida, las demás seguirán vigentes.',
                  },
                ],
              },
              {
                id: '5-2',
                heading: '5.2. Ley Aplicable y Jurisdicción',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Este documento se rige por la legislación de la República de Turquía, siendo competentes los tribunales de Estambul (Çağlayan), sin perjuicio de las normas imperativas de consumo.',
                  },
                ],
              },
              {
                id: '5-3',
                heading: '5.3. Contacto',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '**Titular / Desarrollador:** Arif Kılıç — Desarrollador',
                      '**Correo:** Antrikotveguller@gmail.com',
                      '**Sitio Web:** https://antrikotveguller.itch.io/',
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  fr: {
    metadata: {
      documentTitle: 'TaleBound — Conditions d’Utilisation, Propriété Intellectuelle, Confidentialité & Sécurité',
      lastUpdatedDate: '18 décembre 2026',
      effectiveDate: '18 décembre 2026',
      owner: 'Arif Kılıç — Développeur',
      email: 'Antrikotveguller@gmail.com',
      website: 'https://antrikotveguller.itch.io/',
      jurisdiction: 'Istanbul, Turquie',
    },
    preamble: [
      'Ce document régit les conditions d’utilisation, la propriété intellectuelle, l’interdiction de revente commerciale, les clauses de non-responsabilité, la confidentialité et l’architecture de sécurité de **TaleBound** (« l’Application »).',
      'En ouvrant, utilisant ou exportant depuis l’Application, vous acceptez l’ensemble de ces dispositions.',
    ],
    tabSections: [
      {
        id: 'terms',
        badge: 'Partie 1',
        parts: [
          {
            id: 'part-1',
            number: '01',
            title: 'PARTIE 1 — CONDITIONS D’UTILISATION ET LICENCE',
            subsections: [
              {
                id: '1-1',
                heading: '1.1. Parties et Droits sur l’Application',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Arif Kılıç — Développeur (« Développeur ») détient exclusivement tous les droits sur le code source, les moteurs d’exportation (HTML / ZIP / PWA), l’interface, le nom **TaleBound**, le logo et la documentation. L’Utilisateur reçoit uniquement un droit d’utilisation personnel ou créatif non exclusif, non cessible et révocable via navigateur.',
                  },
                ],
              },
              {
                id: '1-2',
                heading: '1.2. Interdiction de Vente et Redistribution de l’Éditeur',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Il est strictement interdit de vendre, louer, sous-licencier ou redistribuer TaleBound ou ses builds sous une autre marque sans accord écrit.',
                      'Il est interdit d’altérer les mentions de marque/droits d’auteur ou d’utiliser TaleBound pour laisser croire à un parrainage officiel.',
                    ],
                  },
                ],
              },
              {
                id: '1-3',
                heading: '1.3. Jeux Créés par l’Utilisateur (Droits du Créateur)',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '**Tous les droits sur les histoires, dialogues, visuels, musiques et jeux exportés (HTML / ZIP / PWA) appartiennent exclusivement à l’Utilisateur créateur.**',
                      'L’Utilisateur peut publier, partager ou **vendre commercialement** ses propres jeux exportés (sous réserve des licences des médias tiers qu’il y intègre).',
                    ],
                  },
                ],
              },
              {
                id: '1-4',
                heading: '1.4. Usages Interdits et Composants Tiers',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Interdiction de produire des contenus illégaux, haineux, portant atteinte aux mineurs ou violant les droits d’autrui, ou de contourner les contrôles de sécurité.',
                      'Les polices Google Fonts (si activées) et bibliothèques open source restent soumises à leurs licences respectives.',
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
        badge: 'Partie 2',
        parts: [
          {
            id: 'part-2',
            number: '02',
            title: 'PARTIE 2 — NON-RESPONSABILITÉ ET INDEMNISATION',
            subsections: [
              {
                id: '2-1',
                heading: '2.1. Fourniture « EN L’ÉTAT » et Sauvegardes',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'L’Application est fournie **« telle quelle »** sans garantie de fonctionnement ininterrompu ni contre l’effacement du cache navigateur. **Sauvegardez régulièrement vos projets en `.talebound.zip` ou `.json`.**',
                  },
                ],
              },
              {
                id: '2-2',
                heading: '2.2. Contenu Utilisateur, Limitation et Indemnisation',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Le Développeur n’héberge ni ne modère les créations des Utilisateurs et décline toute responsabilité concernant les dommages indirects ou pertes de données. L’Utilisateur garantit le Développeur contre toute réclamation liée à ses contenus.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'privacy-security',
        badge: 'Parties 3–4',
        parts: [
          {
            id: 'part-3',
            number: '03',
            title: 'PARTIE 3 — CONFIDENTIALITÉ (LOCAL-FIRST)',
            subsections: [
              {
                id: '3-1',
                heading: '3.1. Traitement Local',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Vos projets et médias restent dans **IndexedDB** sur votre appareil et ne sont envoyés vers aucun serveur du Développeur.',
                      '`localStorage` conserve uniquement votre thème et votre langue d’interface.',
                      'Aucun cookie publicitaire ni traceur analytique n’est utilisé ; aucune donnée d’enfants de moins de 13 ans n’est collectée.',
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'part-4',
            number: '04',
            title: 'PARTIE 4 — SÉCURITÉ',
            subsections: [
              {
                id: '4-1',
                blocks: [
                  {
                    kind: 'ordered',
                    items: [
                      '**Protection XSS :** Échappement strict des textes et JSON dans les jeux exportés.',
                      '**Imports Sécurisés :** Vérification de signature binaire, rejet des SVG/scripts, nettoyage EXIF/XMP et limites de taille.',
                      '**Signalement :** Contactez Antrikotveguller@gmail.com pour tout signalement de faille.',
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
        badge: 'Partie 5',
        parts: [
          {
            id: 'part-5',
            number: '05',
            title: 'PARTIE 5 — DISPOSITIONS GÉNÉRALES & CONTACT',
            subsections: [
              {
                id: '5-1',
                heading: '5.1. Droit Applicable et Contact',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Ce document est régi par le droit de la République de Turquie (tribunaux d’Istanbul Çağlayan, sous réserve des règles impératives de protection des consommateurs).',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      '**Titulaire / Développeur :** Arif Kılıç — Développeur',
                      '**E-mail :** Antrikotveguller@gmail.com',
                      '**Site web :** https://antrikotveguller.itch.io/',
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  ja: {
    metadata: {
      documentTitle: 'TaleBound — 利用規約・知的財産権・プライバシーおよびセキュリティポリシー',
      lastUpdatedDate: '2026年12月18日',
      effectiveDate: '2026年12月18日',
      owner: 'Arif Kılıç — 開発者',
      email: 'Antrikotveguller@gmail.com',
      website: 'https://antrikotveguller.itch.io/',
      jurisdiction: 'トルコ・イスタンブール',
    },
    preamble: [
      '本文書は、ブラウザ上で動作するビジュアルノベル制作エンジン **TaleBound**（以下「本アプリ」）の利用規約、知的財産権、商用再配布禁止、免責事項、プライバシー原則、およびセキュリティ設計を定めるものです。',
      '本アプリを開く、利用する、プロジェクトを作成する、または書き出し機能を使用することで、本文書の全条項に同意したものとみなされます。',
    ],
    tabSections: [
      {
        id: 'terms',
        badge: '第1部',
        parts: [
          {
            id: 'part-1',
            number: '01',
            title: '第1部 — 利用規約およびライセンス',
            subsections: [
              {
                id: '1-1',
                heading: '1.1. 本アプリの権利帰属（開発者専有）',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'TaleBound のソースコード、構成、書き出しエンジン（HTML / ZIP / PWA）、画像処理、UI/UX、名称・ロゴ等の権利はすべて単独の権利者である Arif Kılıç（開発者）に帰属します。ユーザーには個人または創作目的でブラウザ上から利用するための非独占・譲渡不可・撤回可能な限定的利用権のみが付与されます。',
                  },
                ],
              },
              {
                id: '1-2',
                heading: '1.2. 本アプリの商用販売・再配布の禁止',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '開発者の書面による許可なく、本アプリ自体やそのコピーを有償販売・賃貸・再配布・リブランド（「クローン」「ホワイトラベル」）することは禁止されています。',
                      '著作権表示やブランド・イントロ要素の不正な除去・リバースエンジニアリング（強行法規の例外を除く）は禁止されています。',
                    ],
                  },
                ],
              },
              {
                id: '1-3',
                heading: '1.3. ユーザー制作ゲームおよびコンテンツの権利（制作者帰属）',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '**ユーザーが本アプリで制作した物語、セリフ、キャラクター、画像、音楽、翻訳、プロジェクトファイル、書き出し済みゲーム（HTML / ZIP / PWA）の著作権および知的財産権はすべてユーザーに帰属します。**',
                      '開発者はユーザー制作物に対する所有権・収益分配を一切主張しません。ユーザーは自作ゲームを自由に公開・共有・**商用販売**できます（組み込む第三者素材のライセンス遵守はユーザーの責任となります）。',
                    ],
                  },
                ],
              },
              {
                id: '1-4',
                heading: '1.4. 禁止事項および第三者フォント等',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '違法コンテンツ、ヘイト、児童搾取、マルウェア配布、セキュリティ検証の回避行為を禁止します。',
                      'Google Fonts 等やオープンソースライブラリはそれぞれのライセンスに従います。',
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
        badge: '第2部',
        parts: [
          {
            id: 'part-2',
            number: '02',
            title: '第2部 — 免責事項および補償',
            subsections: [
              {
                id: '2-1',
                heading: '2.1. 現状有姿（AS-IS）提供とバックアップ推奨',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: '本アプリは**「現状有姿」**で提供され、無停止動作やブラウザキャッシュ消去等に対するデータ保証は行いません。**定期的な `.talebound.zip` / `.json` バックアップの保存を強く推奨します。**',
                  },
                ],
              },
              {
                id: '2-2',
                heading: '2.2. ユーザーコンテンツ・責任制限・補償',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: '開発者はユーザーが制作・配布するゲーム内容を事前審査・ホストせず、間接損害やデータ損失について責任を負いません。利用規約違反または第三者権利侵害により生じた紛争・費用についてはユーザーが補償責任を負います。',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'privacy-security',
        badge: '第3–4部',
        parts: [
          {
            id: 'part-3',
            number: '03',
            title: '第3部 — プライバシーポリシー（ローカル優先設計）',
            subsections: [
              {
                id: '3-1',
                heading: '3.1. ローカルデータ保存',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'プロジェクト・画像・音声はブラウザ内の **IndexedDB** にのみ保存され、開発者サーバーには一切送信されません。',
                      '`localStorage` には UI テーマおよび言語設定のみを保存します。',
                      '広告 Cookie や行動追跡トラッカーは使用せず、13歳未満の個人情報を故意に収集しません。',
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'part-4',
            number: '04',
            title: '第4部 — セキュリティポリシー',
            subsections: [
              {
                id: '4-1',
                blocks: [
                  {
                    kind: 'ordered',
                    items: [
                      '**XSS 対策:** 書き出しゲーム内のテキスト・JSON データを安全にエスケープ処理します。',
                      '**安全なインポート:** マジックバイト検証、SVG 等のスクリプト含有画像拒否、EXIF/XMP メタデータ除去、サイズ制限を実施します。',
                      '**脆弱性報告:** セキュリティ上の不具合は公開前に Antrikotveguller@gmail.com までご連絡ください。',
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
        badge: '第5部',
        parts: [
          {
            id: 'part-5',
            number: '05',
            title: '第5部 — 一般条項および連絡先',
            subsections: [
              {
                id: '5-1',
                heading: '5.1. 準拠法・裁判管轄・連絡先',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: '本文書はトルコ共和国法に準拠し、強行的な消費者保護法規が定める場合を除き、イスタンブール（チャアラン）裁判所を管轄裁判所とします。',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      '**権利者 / 開発者:** Arif Kılıç — 開発者',
                      '**メール:** Antrikotveguller@gmail.com',
                      '**Webサイト:** https://antrikotveguller.itch.io/',
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  ru: {
    metadata: {
      documentTitle: 'TaleBound — Условия использования, интеллектуальная собственность, конфиденциальность и безопасность',
      lastUpdatedDate: '18 декабря 2026 г.',
      effectiveDate: '18 декабря 2026 г.',
      owner: 'Arif Kılıç — Разработчик',
      email: 'Antrikotveguller@gmail.com',
      website: 'https://antrikotveguller.itch.io/',
      jurisdiction: 'Стамбул, Турция',
    },
    preamble: [
      'Настоящий документ определяет условия использования, права интеллектуальной собственности, запрет на коммерческую перепродажу, отказ от ответственности, политику конфиденциальности и архитектуру безопасности браузерного движка визуальных новелл **TaleBound** («Приложение»).',
      'Открывая, используя Приложение или его функции экспорта, вы принимаете все положения настоящего документа.',
    ],
    tabSections: [
      {
        id: 'terms',
        badge: 'Раздел 1',
        parts: [
          {
            id: 'part-1',
            number: '01',
            title: 'РАЗДЕЛ 1 — УСЛОВИЯ ИСПОЛЬЗОВАНИЯ И ЛИЦЕНЗИЯ',
            subsections: [
              {
                id: '1-1',
                heading: '1.1. Права на Приложение',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Все права на исходный код, движки экспорта (HTML / ZIP / PWA), обработку изображений, интерфейс, бренд **TaleBound**, логотип и документацию принадлежат исключительно Arif Kılıç — Разработчику. Пользователю предоставляется неисключительное, непередаваемое и отзывное право работы в браузере для личного или творческого использования.',
                  },
                ],
              },
              {
                id: '1-2',
                heading: '1.2. Запрет перепродажи и клонирования Приложения',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Запрещается продавать, сдавать в аренду, сублицензировать или распространять TaleBound либо его сборки под другим брендом без письменного разрешения.',
                      'Запрещается удалять уведомления об авторских правах и бренде разработчика.',
                    ],
                  },
                ],
              },
              {
                id: '1-3',
                heading: '1.3. Игры пользователей (Права принадлежат автору)',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      '**Все авторские и имущественные права на созданные Пользователем сюжеты, диалоги, графику, музыку, переводы и экспортированные игры (HTML / ZIP / PWA) принадлежат исключительно Пользователю.**',
                      'Разработчик не претендует на долю или права на ваши игры. Вы вправе свободно распространять и **продавать свои игры** (при соблюдении лицензий сторонних материалов).',
                    ],
                  },
                ],
              },
              {
                id: '1-4',
                heading: '1.4. Запрещённые действия',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Запрещено создавать незаконный контент, материалы с насилием или эксплуатацией детей, распространять вредоносный код и обходить проверки безопасности.',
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
        badge: 'Раздел 2',
        parts: [
          {
            id: 'part-2',
            number: '02',
            title: 'РАЗДЕЛ 2 — ОТКАЗ ОТ ГАРАНТИЙ И ВОЗМЕЩЕНИЕ УБЫТКОВ',
            subsections: [
              {
                id: '2-1',
                heading: '2.1. Предоставление «КАК ЕСТЬ» (AS-IS)',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Приложение предоставляется **«как есть»** без гарантий сохранности данных при очистке кэша браузера или сбоях оборудования. **Регулярно сохраняйте резервные копии `.talebound.zip` или `.json`.**',
                  },
                ],
              },
              {
                id: '2-2',
                heading: '2.2. Контент пользователей и ограничение ответственности',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Разработчик не проверяет и не хранит пользовательские игры и не несёт ответственности за косвенные убытки или потерю данных. Пользователь возмещает ущерб по претензиям, вызванным нарушением данных условий.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'privacy-security',
        badge: 'Разделы 3–4',
        parts: [
          {
            id: 'part-3',
            number: '03',
            title: 'РАЗДЕЛ 3 — ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ',
            subsections: [
              {
                id: '3-1',
                heading: '3.1. Локальная архитектура (Local-First)',
                blocks: [
                  {
                    kind: 'bullets',
                    items: [
                      'Проекты, сцены, изображения и аудио хранятся только в **IndexedDB** вашего браузера и не передаются на серверы Разработчика.',
                      '`localStorage` хранит только выбранную тему и язык интерфейса.',
                      'Рекламные cookie и аналитические трекеры не используются; данные детей до 13 лет не собираются.',
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'part-4',
            number: '04',
            title: 'РАЗДЕЛ 4 — ПОЛИТИКА БЕЗОПАСНОСТИ',
            subsections: [
              {
                id: '4-1',
                blocks: [
                  {
                    kind: 'ordered',
                    items: [
                      '**Защита от XSS:** Безопасное экранирование текста и JSON в экспортированных играх.',
                      '**Безопасный импорт:** Проверка сигнатур файлов, блокировка SVG/скриптов, удаление метаданных EXIF/XMP и лимиты размеров.',
                      '**Сообщения об уязвимостях:** Пишите на Antrikotveguller@gmail.com до публичного раскрытия.',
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
        badge: 'Раздел 5',
        parts: [
          {
            id: 'part-5',
            number: '05',
            title: 'РАЗДЕЛ 5 — ОБЩИЕ ПОЛОЖЕНИЯ И КОНТАКТЫ',
            subsections: [
              {
                id: '5-1',
                heading: '5.1. Применимое право и контакты',
                blocks: [
                  {
                    kind: 'paragraph',
                    text: 'Документ регулируется законодательством Турецкой Республики (суды Стамбула, Чаглаян, с учётом императивных норм защиты прав потребителей).',
                  },
                  {
                    kind: 'bullets',
                    items: [
                      '**Правообладатель / Разработчик:** Arif Kılıç — Разработчик',
                      '**E-mail:** Antrikotveguller@gmail.com',
                      '**Веб-сайт:** https://antrikotveguller.itch.io/',
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

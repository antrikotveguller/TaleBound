import type {GuideSection} from './types';

export const GUIDE_SECTIONS_ES: GuideSection[] = [
  {
    id: 'about',
    number: '01',
    shortTitle: 'Acerca de',
    title: 'Acerca de TaleBound',
    intro:
      'TaleBound es un estudio local (local-first) diseñado para crear novelas visuales interactivas e historias ramificadas directamente en tu navegador sin programar.',
    diagram: 'workflow',
    diagramCaption: 'Flujo de producción de 5 pasos: Diseño Visual, Menú Principal, Editor de Escenas, Resumen y Exportar.',
    cards: [
      {
        id: 'about-what',
        title: '¿Qué es TaleBound y para quién está pensado?',
        summary:
          'Convierte guiones, ilustraciones y música en novelas visuales jugables directamente en tu dispositivo.',
        paragraphs: [
          'Una novela visual combina fondos, sprites de personajes, cuadro de diálogo, audio y decisiones del jugador en una narrativa interactiva.',
          'Todo se edita localmente en tu navegador: sin cuentas ni subidas a servidores. Los proyectos y archivos multimedia permanecen en IndexedDB.',
        ],
        bullets: [
          'Para quién es: Escritores, ilustradores, estudiantes, equipos de game jam y desarrolladores independientes.',
          'Géneros compatibles: Misterio, terror, ciencia ficción, drama, comedia, formación interactiva y portafolios narrativos.',
          'No incluye sincronización en la nube ni cuentas; las copias se realizan manualmente con .talebound.zip.',
        ],
      },
      {
        id: 'about-core-features',
        title: 'Funciones Principales',
        summary:
          'Las herramientas reales del estudio se organizan en cinco pasos guiados.',
        bullets: [
          '1. Diseño Visual: Resolución y proporción (fuente única), tipografía, borde y opacidad del diálogo, selector de color integrado, sonido y velocidad de máquina de escribir.',
          '2. Menú Principal: Título, fondo, música, splash inicial, estilo de botones, créditos y editor visual X/Y/Z.',
          '3. Editor de Escenas: Escenas, diálogos, traducciones, movimiento A→B y Dither Lab de 15 algoritmos.',
          '4. Resumen y Estado: Revisión general de escenas, archivos y advertencias.',
          '5. Vista Previa y Exportación: Reproductor completo, HTML único, Paquete ZIP y Paquete PWA.',
        ],
        callouts: [
          {
            tone: 'info',
            title: 'Alcance Real',
            text: 'TaleBound exporta solo HTML único, ZIP y PWA. No existe un modo independiente "HTML basado en CDN", ni cuentas en la nube, ni editor de "Salas/Habitaciones" en el menú.',
          },
        ],
      },
    ],
  },
  {
    id: 'getting-started',
    number: '02',
    shortTitle: 'Inicio',
    title: 'Primeros Pasos',
    intro:
      'Conoce la interfaz, crea tu primer proyecto y protege tu trabajo con copias de seguridad.',
    targetStep: 1,
    cards: [
      {
        id: 'gs-workspace',
        title: 'Espacio de Trabajo y Barra Superior',
        summary:
          'Accede a copias de seguridad, la guía, Identidad de la App (PWA), idioma y tema desde el encabezado.',
        bullets: [
          'Navegación de pasos: Cambia libremente entre los pasos 1–5 sin perder datos.',
          'Vista previa en vivo: Muestra cambios al instante con una insignia de resolución de solo lectura.',
          'Menú superior: Exportar/importar .talebound.zip o .json, nuevo proyecto y pantalla completa.',
        ],
      },
      {
        id: 'gs-first-project',
        title: 'Orden Recomendado',
        summary:
          'Sigue esta secuencia para pasar de cero a una compilación jugable.',
        steps: [
          'Paso 1 (Diseño Visual): Elige resolución (1280×720, 16:9 por defecto), fuente, colores y efecto de máquina de escribir.',
          'Paso 2 (Menú Principal): Configura título, subtítulo, fondo y música opcional.',
          'Paso 3 (Editor de Escenas): Crea la primera escena, añade diálogos, personajes y opciones.',
          'Paso 4 (Resumen y Estado): Revisa archivos faltantes o enlaces rotos.',
          'Paso 5 (Vista Previa y Exportación): Prueba el juego completo y descarga tu paquete.',
        ],
      },
      {
        id: 'gs-reopen',
        title: 'Guardado, Copias y Reapertura',
        summary:
          'Conserva respaldos externos por si se borra el almacenamiento del navegador.',
        bullets: [
          '.talebound.zip: Incluye configuración y todos los recursos de imagen/audio.',
          '.json: Solo estructura del proyecto, sin archivos multimedia.',
          'Protección multipestaña: Si otra pestaña guarda una versión más reciente, la antigua bloquea el autoguardado.',
        ],
      },
    ],
  },
  {
    id: 'visual-design',
    number: '03',
    shortTitle: 'Diseño Visual',
    title: 'Diseño Visual y Tema',
    intro:
      'El Paso 1 es el único lugar para ajustar resolución, proporción, tipografía, cuadro de diálogo, colores y máquina de escribir.',
    targetStep: 1,
    cards: [
      {
        id: 'vd-resolution',
        title: 'Resolución y Proporción (Fuente Única)',
        summary:
          'Todas las vistas previas y exportaciones leen la resolución elegida en el Paso 1.',
        bullets: [
          '1280 × 720 (16:9) — Predeterminado horizontal.',
          '1600 × 900 (16:9) — Horizontal de mayor detalle.',
          '1920 × 1080 (16:9) — Full HD horizontal.',
          '1080 × 1920 (9:16) — Vertical para móvil.',
          '1024 × 768 (4:3) — Clásico retro.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Las insignias de los pasos 2, 3 y 5 son de solo lectura. Se eliminaron las tarjetas antiguas de plantillas de género para que personalices tu diseño directamente.',
          },
        ],
      },
      {
        id: 'vd-typography-box',
        title: 'Fuentes, Marco y Opacidad',
        summary:
          'Combina 11 fuentes con 5 estilos de borde y opacidad ajustable.',
        bullets: [
          'Fuentes: Pixelify Sans, Silkscreen, Courier Prime, Cormorant Garamond, Lora, Bricolage Grotesque, Nunito, Plus Jakarta Sans, JetBrains Mono, Chakra Petch y Noto Sans.',
          'Bordes: Pixel Stepped, Double Frame, Thin Solid, Rounded Soft y Minimal Flat.',
          'Control deslizante de opacidad para equilibrar contraste y fondo.',
        ],
      },
      {
        id: 'vd-color-picker',
        title: 'Selector de Color Integrado',
        summary:
          'Todos los campos de color abren el selector oscuro propio de TaleBound.',
        bullets: [
          'Edición directa en HEX, RGB y HSL.',
          'Controles de tono, saturación y brillo con paletas predefinidas.',
          'Comparación lado a lado entre color anterior y nuevo con botones Aplicar y Cancelar.',
          'Adaptado a móvil, tableta y escritorio con teclado y tacto.',
        ],
      },
      {
        id: 'vd-typewriter',
        title: 'Sonido y Velocidad de Escritura',
        summary:
          'Ajusta el ritmo del texto y el audio opcional por tecla.',
        bullets: [
          'Sonidos: ninguno, máquina de escribir clásica, teclado suave y retro 8-bit.',
          'Velocidades: lenta (60 ms), media (34 ms), rápida (16 ms) y control fino en ms.',
        ],
      },
    ],
  },
  {
    id: 'main-menu',
    number: '04',
    shortTitle: 'Menú Principal',
    title: 'Diseño del Menú Principal',
    intro:
      'Configura pantalla de título, fondo, música, botones, créditos y posiciones X/Y/Z en el Paso 2.',
    targetStep: 2,
    diagram: 'coords',
    diagramCaption: 'Sistema de coordenadas del Editor de Diseño: 9 anclajes, X/Y (% / px / center) y capa Z (-100 a +100).',
    cards: [
      {
        id: 'mm-identity',
        title: 'Título, Fondo, Música y Splash',
        summary:
          'Define la primera impresión visual y sonora de tu novela.',
        bullets: [
          'Título y subtítulo adaptados al idioma del juego.',
          'Fondo arrastrable desde la biblioteca con soporte para Dither Lab.',
          'Música de menú iniciada tras la primera interacción del jugador.',
          'Imagen de introducción (splash) opcional con duración configurable.',
        ],
      },
      {
        id: 'mm-buttons',
        title: 'Opciones y Estilo de Botones',
        summary:
          'Personaliza las acciones integradas y la sección de créditos.',
        bullets: [
          'Botones: Jugar, Continuar, Nuevo Juego, Cargar, Guardar, Galería, Ajustes, Acerca de/Créditos y Salir.',
          'Alineación (izquierda/centro/derecha), borde y colores con el selector integrado.',
          'Textos de créditos y autor editables directamente aquí.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'No existe un editor separado de "Salas". Las ubicaciones de escenario para posicionar personajes están en el Paso 3.',
          },
        ],
      },
      {
        id: 'mm-layout-editor',
        title: 'Editor Visual X/Y/Z, Reglas y Alineación',
        summary:
          'Activa el diseño personalizado para mover elementos arrastrando o con valores exactos.',
        bullets: [
          '9 puntos de anclaje y unidades %, px o center.',
          'Capa Z de -100 a +100.',
          'Reglas, guías y ajuste a cuadrícula (8 / 10 / 16 / 20 / 25 / 40 / 50 px).',
          'Alineación múltiple, bloqueo/visibilidad, elementos propios, Deshacer/Rehacer (40 pasos) y vista móvil/tableta/escritorio.',
        ],
      },
    ],
  },
  {
    id: 'scene-editor',
    number: '05',
    shortTitle: 'Escenas',
    title: 'Editor de Escenas',
    intro:
      'Crea escenas, añade fondos y audio, traduce diálogos y anima personajes de A a B en el Paso 3.',
    targetStep: 3,
    cards: [
      {
        id: 'se-scenes',
        title: 'Escenas e Idiomas',
        summary:
          'Administra secuencias lineales o árboles de decisiones con traducciones integradas.',
        bullets: [
          'Crear, duplicar, reordenar y eliminar escenas.',
          'Escenas hijas directas desde una opción para ramificar rápido.',
          'Idiomas adicionales con selector en botones o desplegable.',
        ],
      },
      {
        id: 'se-media-audio',
        title: 'Fondos, Audio y Dither Lab',
        summary:
          'Estiliza imágenes y controla la pista de audio por escena.',
        bullets: [
          'Audio: continuar pista anterior, asignar sonido propio o silenciar.',
          'Modo pixel-art para escalado nítido.',
          'Dither Lab con 15 algoritmos (Bayer 2×2–16×16, Clustered Dot, Blue Noise, Floyd-Steinberg, Atkinson, JJN, Stucki, Sierra, Sierra Lite, Scanline, Random Grain) y paletas retro.',
        ],
      },
      {
        id: 'se-characters',
        title: 'Personajes y Movimiento A→B',
        summary:
          'Posiciona sprites y prueba animaciones en tiempo real.',
        bullets: [
          'Ubicaciones predefinidas (Izquierda, Centro, Derecha, Primer plano, Fondo, Fuera de escena) o personalizadas.',
          'Puntos A y B clicables o por %; sincronización with-scene o before-dialogue.',
          'Orientación auto, normal o flipped; botón de prueba Reproducir/Detener.',
        ],
      },
    ],
  },
  {
    id: 'branching',
    number: '06',
    shortTitle: 'Ramificación',
    title: 'Ramificación y Decisiones',
    intro:
      'Vincula opciones con escenas, guarda decisiones en variables y aplica condiciones.',
    targetStep: 3,
    diagram: 'branching',
    diagramCaption: 'Solo las opciones con texto válido y condición cumplida aparecen para el jugador.',
    cards: [
      {
        id: 'br-choices',
        title: 'Opciones y Enlaces',
        summary:
          'Conecta escenas de forma segura con validación antes de exportar.',
        bullets: [
          'Cada opción apunta a una escena o crea una escena hija enlazada.',
          'Las opciones vacías o con condición no cumplida se ocultan automáticamente.',
        ],
      },
      {
        id: 'br-variables',
        title: 'Variables y Condiciones',
        summary:
          'Gestiona banderas, puntos o inventario sin código.',
        bullets: [
          'Efectos: set, add, toggle y clear en escenas u opciones.',
          'Operadores: truthy, eq, neq, gt, gte, lt y lte.',
        ],
        exampleLabel: 'Ejemplo',
        exampleText: 'Establece "has_key" en true al recoger una llave y protege "Abrir puerta" con condition: has_key (truthy).',
        code: `effect:   { variable: "has_key", op: "set", value: true }
condition:{ variable: "has_key", operator: "truthy" }`,
      },
    ],
  },
  {
    id: 'media',
    number: '07',
    shortTitle: 'Multimedia',
    title: 'Gestión de Archivos Multimedia',
    intro:
      'Formatos admitidos, límites reales, limpieza de metadatos y optimización segura.',
    cards: [
      {
        id: 'md-formats',
        title: 'Formatos y Seguridad',
        summary:
          'Solo se permiten imágenes raster seguras y audio estándar.',
        bullets: [
          'Imágenes: PNG, JPEG, WebP, GIF y AVIF.',
          'Audio: MP3, OGG, WAV, M4A, AAC, FLAC y WebM.',
          'SVG, SVGZ, HTML, XHTML y XML se bloquean por seguridad.',
          'Eliminación de EXIF, GPS, XMP e IPTC en formatos compatibles.',
        ],
      },
      {
        id: 'md-limits',
        title: 'Límites Reales',
        summary:
          'Umbrales aplicados para mantener buen rendimiento.',
        bullets: [
          'Imagen máx.: 25 MB. Audio máx.: 50 MB (aviso WAV ≥ 3 MB).',
          'Máximo 1.500 archivos por proyecto.',
          'Aviso de HTML único por encima de 40 MB de multimedia sin comprimir (se recomienda ZIP).',
          'GIF animados y arte pixel-art no se redimensionan; se conserva la transparencia.',
        ],
      },
    ],
  },
  {
    id: 'save-system',
    number: '08',
    shortTitle: 'Guardado',
    title: 'Sistema de Guardado',
    intro:
      'TaleBound separa el autoguardado del estudio de las ranuras del jugador.',
    diagram: 'save-slots',
    diagramCaption: 'IndexedDB aislado por juego: Ranura 0 (Auto) y Ranuras 1–6 (Manuales).',
    cards: [
      {
        id: 'sv-player',
        title: 'Ranuras del Jugador',
        summary:
          'El reproductor integrado y los juegos exportados comparten el mismo motor.',
        bullets: [
          '6 ranuras manuales (1–6) + 1 automática (0).',
          'Guarda escena, progreso del diálogo, variables y fecha.',
          'Aislamiento por gameKey en IndexedDB.',
        ],
        callouts: [
          {
            tone: 'warning',
            text: 'Los guardados son locales en el navegador. Borrar datos del sitio o cambiar de dispositivo/dominio no conserva las partidas.',
          },
        ],
      },
      {
        id: 'sv-studio',
        title: 'Autoguardado del Estudio',
        summary:
          'Guarda cambios continuamente en IndexedDB con bloqueo ante conflictos entre pestañas.',
        bullets: [
          'Una pestaña desactualizada bloquea el autoguardado para evitar sobrescribir cambios nuevos.',
          'Usa .talebound.zip para mover proyectos entre equipos.',
        ],
      },
    ],
  },
  {
    id: 'preview-test',
    number: '09',
    shortTitle: 'Pruebas',
    title: 'Vista Previa y Pruebas',
    intro:
      'Valida diseño, decisiones, audio y guardado antes de publicar.',
    targetStep: 5,
    cards: [
      {
        id: 'pt-live',
        title: 'Vista Previa y Resumen (Paso 4)',
        summary:
          'Revisa cambios al instante y audita advertencias del proyecto.',
        bullets: [
          'La vista previa refleja color, fuente, borde y fondo en tiempo real.',
          'El Paso 4 resume escenas, biblioteca multimedia y alertas.',
        ],
      },
      {
        id: 'pt-player',
        title: 'Reproductor Completo y Preflight',
        summary:
          'Prueba el juego con el mismo motor que se exporta.',
        steps: [
          'Pulsa Jugar en el Paso 5 para abrir el reproductor completo.',
          'Comprueba botones, volumen, velocidad del texto y cada rama.',
          'Guarda manualmente y verifica Cargar y Continuar.',
          'Corrige las alertas del panel Preflight antes de descargar.',
        ],
      },
    ],
  },
  {
    id: 'export',
    number: '10',
    shortTitle: 'Exportar',
    title: 'Opciones de Exportación',
    intro:
      'Tres formatos reales: HTML único, Paquete ZIP y Paquete PWA.',
    targetStep: 5,
    diagram: 'export-modes',
    diagramCaption: 'Los 3 modos soportados. No existe exportación "HTML basado en CDN".',
    cards: [
      {
        id: 'ex-modes',
        title: 'HTML único, ZIP y PWA',
        summary:
          'Elige el formato adecuado según tamaño y plataforma.',
        bullets: [
          'HTML único (single-html): Todo incrustado en Base64; ideal para juegos pequeños (ZIP recomendado > 40 MB).',
          'Paquete ZIP (zip-package): index.html + carpeta assets/; óptimo para itch.io y servidores web.',
          'Paquete PWA (pwa-package): manifest.webmanifest, sw.js, offline.html opcional e iconos.',
        ],
      },
      {
        id: 'ex-offline-fonts',
        title: 'Modo Estricto Sin Conexión y Google Fonts',
        summary:
          'Controla las peticiones externas de fuentes con offlineStrict.',
        bullets: [
          'Desactivado (por defecto): carga la fuente desde Google Fonts con respaldo del sistema.',
          'Activado (offlineStrict / offlineStrictFonts): omite Google Fonts para cero peticiones externas.',
        ],
      },
    ],
  },
  {
    id: 'pwa',
    number: '11',
    shortTitle: 'PWA',
    title: 'Preparación PWA e Identidad de App',
    intro:
      'Configura metadatos, iconos, splash y caché para que el juego sea instalable.',
    targetStep: 5,
    diagram: 'pwa-layers',
    diagramCaption: 'Tres capas PWA: Identidad/Iconos, manifest.webmanifest y sw.js.',
    cards: [
      {
        id: 'pwa-identity',
        title: 'Identidad de la App',
        summary:
          'Disponible desde la barra superior o la tarjeta PWA en el Paso 5.',
        bullets: [
          'Nombre (máx. 80), nombre corto (máx. 30, rec. ≤ 12), descripción (máx. 500) y autor (máx. 120).',
          'Colores de tema y fondo con el selector integrado.',
          'Modo: standalone, fullscreen, minimal-ui o browser. Orientación: any, landscape o portrait.',
          'El selector de categoría fue eliminado de la interfaz.',
        ],
      },
      {
        id: 'pwa-icons',
        title: 'Ranuras de Iconos y Splash (9)',
        summary:
          'Completa al menos los 3 iconos obligatorios; el icono maskable usa zona segura del 80%.',
        bullets: [
          'Obligatorios: favicon (64×64), icon-192 (192×192), icon-512 (512×512).',
          'Opcionales: favicon-16/32/48, apple-touch-icon (180×180), maskableIcon (512×512) y splashImage (1080×1920).',
        ],
      },
      {
        id: 'pwa-profiles',
        title: 'Perfiles, HTTPS y Caché',
        summary:
          'Los Service Workers requieren HTTPS o localhost.',
        bullets: [
          'Perfiles: standalone (40 MB), offline-ready (80 MB + fuentes offline) y zip-package (sin aviso de instalación).',
          'Abrir vía file:// desactiva Service Workers; publica en HTTPS o prueba en localhost.',
          'Actualiza cacheVersion al lanzar nuevas versiones.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    number: '12',
    shortTitle: 'Solución',
    title: 'Solución de Problemas',
    intro:
      'Respuestas rápidas para los fallos más habituales.',
    cards: [
      {
        id: 'ts-project-media',
        title: 'Proyecto, Imágenes y Audio',
        summary: 'Revisa formatos, referencias y políticas del navegador.',
        bullets: [
          'El proyecto no abre: Usa un respaldo válido .talebound.zip o .json; se rechazan SVG/XML.',
          'Faltan imágenes: Consulta el Paso 4 o Preflight y vuelve a subir el archivo.',
          'Sin audio: Haz clic/toca primero (bloqueo de reproducción automática) y usa MP3/OGG.',
        ],
      },
      {
        id: 'ts-scenes-saves',
        title: 'Enlaces Rotos, Diálogo Bloqueado y Guardados',
        summary: 'Detecta errores de flujo desde el Paso 3 y Preflight.',
        bullets: [
          'Enlaces/opciones ocultas: Revisa escenas destino borradas, texto vacío y nombres de variables.',
          'Diálogo detenido: Verifica before-dialogue y posibles bucles nextSceneId.',
          'Guardados no cargan: Dependen del dominio/perfil; prueba ZIP/PWA en localhost o HTTPS.',
        ],
      },
      {
        id: 'ts-export-pwa-mobile',
        title: 'HTML, Instalación PWA y Móvil',
        summary: 'Verificaciones finales antes de distribuir.',
        bullets: [
          'HTML demasiado grande: Cambia a ZIP cuando la multimedia supere 40 MB.',
          'PWA no se instala: Confirma HTTPS, iconos 192/512 y rutas de sw.js/manifest.',
          'Desbordamiento móvil: Revisa la proporción del Paso 1 y la vista móvil del Editor de Diseño.',
        ],
      },
    ],
  },
  {
    id: 'best-practices',
    number: '13',
    shortTitle: 'Consejos',
    title: 'Consejos y Buenas Prácticas',
    intro:
      'Hábitos sencillos para proyectos rápidos, claros y estables.',
    cards: [
      {
        id: 'bp-planning',
        title: 'Organización y Optimización',
        summary: 'Mantén recursos ligeros y copias frecuentes.',
        bullets: [
          'Define primero la resolución en el Paso 1.',
          'Usa PNG/WebP para sprites transparentes, WebP/JPEG para fondos y MP3/OGG para música.',
          'Guarda copias .talebound.zip con fecha tras cada hito.',
        ],
      },
      {
        id: 'bp-ux-qa',
        title: 'Legibilidad, Variables y QA',
        summary: 'Revisa el juego como un jugador nuevo.',
        bullets: [
          'Asegura buen contraste entre fondo del cuadro de diálogo y texto.',
          'Usa claves de variable cortas y consistentes (p. ej. has_key, trust_score).',
          'Prueba en escritorio y móvil; activa offlineStrict si no deseas tráfico externo.',
        ],
      },
    ],
  },
];

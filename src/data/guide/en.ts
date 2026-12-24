import type {GuideSection} from './types';

export const GUIDE_SECTIONS_EN: GuideSection[] = [
  {
    id: 'about',
    number: '01',
    shortTitle: 'About',
    title: 'About TaleBound',
    intro:
      'TaleBound is a local-first studio built for creating interactive visual novels and branching stories right in your browser without writing code.',
    diagram: 'workflow',
    diagramCaption: 'TaleBound 5-step production flow: Visual Design, Main Menu, Scene Editor, Summary, and Export.',
    cards: [
      {
        id: 'about-what',
        title: 'What Is TaleBound and Who Is It For?',
        summary:
          'Turn scripts, artwork, and music into playable web visual novels entirely on your own device.',
        paragraphs: [
          'A visual novel combines background illustrations, character sprites, a dialogue box, audio, and player choices into an interactive narrative.',
          'TaleBound runs locally inside your browser: no account, no server uploads. Project records and media blobs stay in your browser’s IndexedDB storage.',
        ],
        bullets: [
          'Who it serves: Writers, illustrators, students, game jam teams, and solo indie developers.',
          'Supported genres: Mystery, horror, sci-fi, drama, comedy, educational scenarios, and short interactive portfolios.',
          'No cloud sync or multi-user backend is built in; backups use manual .talebound.zip packages.',
        ],
      },
      {
        id: 'about-core-features',
        title: 'Core Features and Workflow',
        summary:
          'Every currently implemented tool is organized across five wizard steps.',
        bullets: [
          '1. Visual Design: Single-source resolution & aspect ratio, fonts, dialogue border/opacity, custom in-app color picker, typewriter sound, and speed.',
          '2. Main Menu: Title, background, music, optional developer intro splash, button styling, credits/sub-screens, and visual X/Y/Z layout editor.',
          '3. Scene Editor: Scene creation, dialogue & speakers, multi-language translations, A→B character motion, and 15-algorithm Dither Lab.',
          '4. Summary & Status: Project overview, scene counts, and media pool audit.',
          '5. Preview & Export: Full playable game test, Single HTML, ZIP Package, and PWA Package export.',
        ],
        callouts: [
          {
            tone: 'info',
            title: 'Scope Disclosure',
            text: 'TaleBound exports Single HTML, ZIP Package, and PWA Package only. There is no separate "CDN-based HTML" export mode, no cloud accounts, and no separate Main Menu "Room" map editor.',
          },
        ],
      },
    ],
  },
  {
    id: 'getting-started',
    number: '02',
    shortTitle: 'Getting Started',
    title: 'Getting Started',
    intro:
      'Learn the studio layout, start your first project, and build safe backup habits.',
    targetStep: 1,
    cards: [
      {
        id: 'gs-workspace',
        title: 'Main Workspace & Header Controls',
        summary:
          'Use the header bar for project backups, the guide, App Identity (PWA), UI language, and theme switching.',
        bullets: [
          'Step navigation bar: Move freely between Steps 1–5 without losing unsaved edits.',
          'Live Preview panel: Reflects styling and scene updates instantly with a read-only resolution badge.',
          'Header menu: Export/import .talebound.zip or .json, start a new project, and toggle fullscreen.',
        ],
      },
      {
        id: 'gs-first-project',
        title: 'Recommended First-Project Order',
        summary:
          'Follow these five steps to go from an empty canvas to a playable build.',
        steps: [
          'Step 1 (Visual Design): Pick your resolution & aspect ratio (default 1280×720, 16:9), font, colors, and typewriter feel.',
          'Step 2 (Main Menu): Set the game title, subtitle, background image, and optional menu music.',
          'Step 3 (Scene Editor): Add your opening scene, write dialogue, and attach characters or branching choices.',
          'Step 4 (Summary & Status): Check for missing assets or broken links.',
          'Step 5 (Preview & Export): Playtest start to finish and download your build.',
        ],
        callouts: [
          {
            tone: 'tip',
            text: 'TaleBound autosaves to IndexedDB, and downloading a .talebound.zip backup before major edits protects you if browser storage is ever cleared.',
          },
        ],
      },
      {
        id: 'gs-reopen',
        title: 'Saving, Backups & Reopening Projects',
        summary:
          'Keep portable backups outside the browser so your work survives device changes.',
        bullets: [
          '.talebound.zip: Bundles project settings plus all uploaded image and audio files.',
          '.json: Exports/imports structure only (no binary media files).',
          'Multi-tab safety: Opening the same project in two tabs locks autosave in the stale tab to prevent silent overwrites.',
        ],
      },
    ],
  },
  {
    id: 'visual-design',
    number: '03',
    shortTitle: 'Visual Design',
    title: 'Visual Design & Theme Settings',
    intro:
      'Step 1 (Visual Design) is the single center for resolution, aspect ratio, typography, dialogue styling, colors, and typewriter effects.',
    targetStep: 1,
    cards: [
      {
        id: 'vd-resolution',
        title: 'Resolution & Aspect Ratio (Single Source)',
        summary:
          'Edit resolution exclusively in Step 1. Main Menu, Live Preview, and all exports read this single setting.',
        bullets: [
          '1280 × 720 (16:9) — Default landscape web preset.',
          '1600 × 900 (16:9) — Sharper landscape stage.',
          '1920 × 1080 (16:9) — Full HD landscape.',
          '1080 × 1920 (9:16) — Portrait mobile layout.',
          '1024 × 768 (4:3) — Classic retro frame.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Resolution badges shown in Steps 2, 3, and 5 are read-only indicators. Legacy preset genre template cards have been removed so you customize your visual identity directly.',
          },
        ],
      },
      {
        id: 'vd-typography-box',
        title: 'Fonts, Dialogue Frame & Opacity',
        summary:
          'Combine 11 curated fonts with 5 border styles and adjustable box opacity.',
        bullets: [
          'Fonts: Pixelify Sans (default), Silkscreen, Courier Prime, Cormorant Garamond, Lora, Bricolage Grotesque, Nunito, Plus Jakarta Sans, JetBrains Mono, Chakra Petch, and Noto Sans.',
          'Borders: Pixel Stepped, Double Frame, Thin Solid, Rounded Soft, and Minimal Flat.',
          'Opacity slider balances backdrop visibility against crisp dialogue readability.',
        ],
      },
      {
        id: 'vd-color-picker',
        title: 'Custom In-App Color Picker',
        summary:
          'Every color control opens TaleBound’s dark-themed custom color picker instead of the OS dialog.',
        bullets: [
          'View and edit exact HEX, RGB, and HSL values directly.',
          'Adjust hue, saturation, and brightness with curated swatch palettes.',
          'Compare previous vs. new color side by side with explicit Apply and Cancel actions.',
          'Responsive across phone, tablet, and desktop viewports with keyboard and touch support.',
        ],
      },
      {
        id: 'vd-typewriter',
        title: 'Typewriter Sound & Speed',
        summary:
          'Control character reveal pace and optional synthesized key audio.',
        bullets: [
          'Sounds: None, Classic Typewriter, Soft Keyboard, and Retro 8-Bit.',
          'Speed presets: Slow (60 ms), Medium (34 ms), Fast (16 ms) plus fine ms slider.',
          'Individual scenes can override typewriter behavior in Step 3.',
        ],
      },
    ],
  },
  {
    id: 'main-menu',
    number: '04',
    shortTitle: 'Main Menu',
    title: 'Main Menu Design',
    intro:
      'Use Step 2 to craft the title screen, background art, audio, button styles, credits, and precise X/Y/Z element placement.',
    targetStep: 2,
    diagram: 'coords',
    diagramCaption: 'Layout Editor coordinate system: 9 anchor points, X/Y in % / px / center, and Z layer (-100 to +100).',
    cards: [
      {
        id: 'mm-identity',
        title: 'Title, Background, Music & Intro Splash',
        summary:
          'Set the opening visual and audio impression of your game.',
        bullets: [
          'Title and subtitle adapt to your active game language and translations.',
          'Background image supports drag-and-drop from the media pool and Dither Lab styling.',
          'Menu music starts cleanly after the player’s first interaction to respect browser autoplay rules.',
          'Optional developer intro splash image with configurable duration.',
        ],
      },
      {
        id: 'mm-buttons',
        title: 'Menu Actions & Button Styling',
        summary:
          'Configure built-in menu entries, credits fields, and visual polish.',
        bullets: [
          'Built-in actions: Play, Continue, New Game, Load, Save, Gallery, Settings, Credits/About, and Quit.',
          'Customize alignment (left/center/right), border width/radius/style, and colors via the custom color picker.',
          'Edit Credits/About title, author, media attribution, and acknowledgments right in Step 2.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'There is no separate "Room" navigation editor in the Main Menu. Built-in and custom Stage Locations for character positioning live inside Step 3 (Scene Editor).',
          },
        ],
      },
      {
        id: 'mm-layout-editor',
        title: 'Visual Layout Editor (X/Y/Z, Rulers, Grid & Align)',
        summary:
          'Enable custom layout mode to drag elements or enter exact coordinates.',
        bullets: [
          '9 anchor points (top-left through bottom-right) determine each element’s reference edge.',
          'Units: % (percent), px (pixels), or center-offset.',
          'Z-index ranges from -100 to +100 for reliable layering.',
          'Rulers, guides, and snap-to-grid steps (8 / 10 / 16 / 20 / 25 / 40 / 50 px).',
          'Multi-select alignment, lock/visibility toggles, custom elements, 40-step Undo/Redo, and Desktop/Tablet/Mobile preview toggles.',
        ],
      },
    ],
  },
  {
    id: 'scene-editor',
    number: '05',
    shortTitle: 'Scene Editor',
    title: 'Scene Editor',
    intro:
      'Step 3 is where you build scenes, assign backgrounds and audio, write localized dialogue, and animate characters from A to B.',
    targetStep: 3,
    cards: [
      {
        id: 'se-scenes',
        title: 'Managing Scenes & Translations',
        summary:
          'Organize linear sequences or branching trees with built-in multi-language support.',
        bullets: [
          'Add, duplicate, reorder (up/down), and delete scenes easily.',
          'Create child scenes directly from a choice to build branching paths rapidly.',
          'Add extra game languages and choose a buttons or dropdown switcher layout.',
        ],
      },
      {
        id: 'se-media-audio',
        title: 'Backgrounds, Audio & Dither Lab',
        summary:
          'Style artwork directly in the studio and control per-scene soundtracks.',
        bullets: [
          'Audio modes: continue previous track, assign custom audio, or mute.',
          'Pixel-art toggle preserves sharp nearest-neighbor scaling.',
          'Dither Lab includes 15 algorithms (Bayer 2×2–16×16, Clustered Dot, Blue Noise, Floyd-Steinberg, Atkinson, JJN, Stucki, Sierra, Sierra Lite, Scanline, Random Grain) and retro palettes (1-bit, Game Boy, CGA, C64).',
        ],
      },
      {
        id: 'se-characters',
        title: 'Characters, Stage Locations & A→B Motion',
        summary:
          'Place sprites and preview entrance/movement paths right on the stage.',
        bullets: [
          'Use built-in Stage Locations (Left, Center, Right, Foreground, Background, Offstage) or create custom ones.',
          'Pick A and B points visually or by entering % coordinates.',
          'Timing mode: with-scene or before-dialogue. Flip mode: auto, normal, or flipped.',
          'Use Play/Stop Motion Test to verify transitions instantly.',
        ],
      },
    ],
  },
  {
    id: 'branching',
    number: '06',
    shortTitle: 'Branching',
    title: 'Branching & Story Choices',
    intro:
      'Connect choices to scenes, record player decisions with variables, and gate options using conditions.',
    targetStep: 3,
    diagram: 'branching',
    diagramCaption: 'Only choices with non-empty text and satisfied variable conditions are shown to players.',
    cards: [
      {
        id: 'br-choices',
        title: 'Choices & Scene Links',
        summary:
          'Route scenes down multiple paths cleanly with automatic validation.',
        bullets: [
          'Point each choice to an existing scene or click Add Child Scene to generate a linked branch.',
          'Unlinked choices and blank labels trigger pre-export warnings so dead ends are caught early.',
          'Blank or unsatisfied conditional choices are automatically hidden from players.',
        ],
      },
      {
        id: 'br-variables',
        title: 'Story Variables & Conditions',
        summary:
          'Track flags, scores, or inventory items without scripting.',
        bullets: [
          'Effects: set, add, toggle, and clear on either scene entry or choice selection.',
          'Operators: truthy, eq, neq, gt, gte, lt, and lte.',
        ],
        exampleLabel: 'Example Logic',
        exampleText: 'Set "has_key" to true on a pickup choice, then gate "Unlock Door" with condition: has_key (truthy).',
        code: `effect:   { variable: "has_key", op: "set", value: true }
condition:{ variable: "has_key", operator: "truthy" }`,
      },
    ],
  },
  {
    id: 'media',
    number: '07',
    shortTitle: 'Media',
    title: 'Media & File Management',
    intro:
      'Understand supported image/audio formats, upload limits, metadata stripping, and safe optimization.',
    cards: [
      {
        id: 'md-formats',
        title: 'Supported Formats & Security',
        summary:
          'Only safe raster images and standard web audio files are allowed.',
        bullets: [
          'Images: PNG, JPEG, WebP, GIF, and AVIF.',
          'Audio: MP3, OGG, WAV, M4A, AAC, FLAC, and WebM.',
          'SVG, SVGZ, HTML, XHTML, and XML uploads are blocked for security.',
          'EXIF, GPS, XMP, and IPTC metadata are stripped on supported image formats.',
        ],
      },
      {
        id: 'md-limits',
        title: 'Real Size Limits & Optimization',
        summary:
          'These thresholds keep editor memory and exported bundles manageable.',
        bullets: [
          'Max image size: 25 MB per file.',
          'Max audio size: 50 MB per file (WAV files ≥ 3 MB show a compression advisory).',
          'Max assets per project: 1,500 records.',
          'Single-HTML raw media warning threshold: 40 MB (ZIP recommended above this).',
          'Animated GIFs and pixel-art assets are never downscaled; alpha transparency is preserved.',
        ],
      },
    ],
  },
  {
    id: 'save-system',
    number: '08',
    shortTitle: 'Save System',
    title: 'Save System (Studio & Player)',
    intro:
      'TaleBound separates studio project autosaves from exported game player save slots.',
    diagram: 'save-slots',
    diagramCaption: 'Player save storage: game-keyed IndexedDB with Slot 0 (Auto-Save) and Slots 1–6 (Manual).',
    cards: [
      {
        id: 'sv-player',
        title: 'Player Save Slots & Continue',
        summary:
          'Both the in-studio player and exported HTML/ZIP/PWA games share the same save engine.',
        bullets: [
          '6 manual slots (Slots 1–6) plus 1 automatic slot (Slot 0 / Auto-Save).',
          'Stores current scene, dialogue progress, story variables, and timestamp.',
          'Saves are isolated by unique gameKey inside IndexedDB.',
        ],
        callouts: [
          {
            tone: 'warning',
            text: 'Saves live locally in the player’s browser. Clearing site data, closing private windows, or switching devices/domains will not carry saves over.',
          },
        ],
      },
      {
        id: 'sv-studio',
        title: 'Studio Autosave & Tab Conflict Lock',
        summary:
          'Your project is saved continuously to IndexedDB with multi-tab protection.',
        bullets: [
          'If another tab saves a newer revision, the stale tab locks autosave to avoid overwriting newer work.',
          'Use .talebound.zip backups to move projects across devices.',
        ],
      },
    ],
  },
  {
    id: 'preview-test',
    number: '09',
    shortTitle: 'Preview & Test',
    title: 'Preview & Testing',
    intro:
      'Validate styling, branching logic, audio, and save/load flow before distributing your game.',
    targetStep: 5,
    cards: [
      {
        id: 'pt-live',
        title: 'Live Preview & Step 4 Summary',
        summary:
          'Review every edit instantly and run a structural audit before exporting.',
        bullets: [
          'Live stage preview reflects color, font, border, and media updates in real time.',
          'Step 4 summarizes scene counts, pool assets, and flagged warnings.',
        ],
      },
      {
        id: 'pt-player',
        title: 'Full Game Player & Preflight Check',
        summary:
          'Test your build with the same runtime engine used in exports.',
        steps: [
          'Launch Play Game in Step 5 to test fullscreen playback.',
          'Verify menu buttons, volume controls, text speed, and every choice branch.',
          'Save manually to a slot, then test Load and Continue.',
          'Fix any warnings reported by the pre-export validation modal.',
        ],
      },
    ],
  },
  {
    id: 'export',
    number: '10',
    shortTitle: 'Export',
    title: 'Export Options',
    intro:
      'TaleBound provides three export modes: Single-File HTML, ZIP Package, and PWA Package.',
    targetStep: 5,
    diagram: 'export-modes',
    diagramCaption: 'All 3 supported export modes. There is no separate "CDN-based HTML" export option.',
    cards: [
      {
        id: 'ex-modes',
        title: 'Single HTML vs. ZIP vs. PWA',
        summary:
          'Choose the output format matching your project size and target host.',
        bullets: [
          'Single HTML (single-html): Embeds all media as Base64 into one .html file. Convenient for small builds; ZIP is advised above 40 MB of raw media.',
          'ZIP Package (zip-package): Outputs index.html plus an assets/ folder. Best for large games, itch.io, and web hosts.',
          'PWA Package (pwa-package): Generates an installable app package with manifest.webmanifest, sw.js, optional offline.html, and icons.',
        ],
      },
      {
        id: 'ex-offline-fonts',
        title: 'Offline-Strict Mode & Google Fonts',
        summary:
          'Control whether exported games make external font requests.',
        bullets: [
          'Default (off): Loads the selected font from Google Fonts, falling back gracefully to system fonts offline.',
          'Enabled (offlineStrict / offlineStrictFonts): Strips all Google Fonts tags for zero external requests.',
          'Note: There is no separate CDN-based HTML export mode; optional Google Fonts is the only external reference.',
        ],
      },
    ],
  },
  {
    id: 'pwa',
    number: '11',
    shortTitle: 'PWA Setup',
    title: 'PWA Preparation & App Identity',
    intro:
      'Configure App Identity metadata, icons, splash art, and caching so players can install your game as an app.',
    targetStep: 5,
    diagram: 'pwa-layers',
    diagramCaption: 'Three PWA package layers: App Identity assets, manifest.webmanifest, and sw.js offline caching.',
    cards: [
      {
        id: 'pwa-identity',
        title: 'App Identity Fields',
        summary:
          'Open App Identity from the header bar or the PWA export card in Step 5.',
        bullets: [
          'App Name (max 80 chars) and Short Name (max 30, recommended ≤ 12 chars).',
          'Description (max 500 chars) and Author (max 120 chars).',
          'Theme Color and Background Color via the custom color picker.',
          'Display Mode: standalone, fullscreen, minimal-ui, or browser.',
          'Orientation: any, landscape, or portrait; start_url & scope hints default to ./.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'The Application Category selector has been removed from the UI and is no longer required.',
          },
        ],
      },
      {
        id: 'pwa-icons',
        title: 'Icon & Splash Slots (9 Sizes)',
        summary:
          'Fill the 3 required slots for installability; maskable icons apply an 80% safe zone.',
        bullets: [
          'Required: favicon (64×64), icon-192 (192×192), and icon-512 (512×512).',
          'Optional: favicon-16, favicon-32, favicon-48, apple-touch-icon (180×180), maskableIcon (512×512), and splashImage (1080×1920).',
          'All icons must be square (except splash) in PNG/JPEG/WebP/GIF/AVIF format.',
        ],
      },
      {
        id: 'pwa-profiles',
        title: 'Profiles, HTTPS & Cache Versioning',
        summary:
          'Service Workers require a secure origin to register and cache assets.',
        bullets: [
          '3 profiles: standalone (40 MB cache), offline-ready (80 MB + strict offline fonts), and zip-package (install prompt off).',
          'Host over HTTPS (or localhost for testing); opening index.html via file:// disables Service Workers.',
          'Bump cacheVersion on updates so returning players receive fresh files.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    number: '12',
    shortTitle: 'Troubleshooting',
    title: 'Troubleshooting',
    intro:
      'Quick fixes for common import, media, audio, scene-flow, save, export, and mobile issues.',
    cards: [
      {
        id: 'ts-project-media',
        title: 'Project Won’t Open, Missing Images, or Silent Audio',
        summary:
          'Check file formats, asset references, and browser autoplay policies first.',
        bullets: [
          'Project won’t open: Confirm the file is a valid .talebound.zip or .json backup; SVG/XML files are rejected.',
          'Missing images: Inspect Step 4 or Preflight missing-asset warnings and re-upload the file.',
          'Silent audio: Browsers block autoplay until a click/tap; verify volume and prefer MP3/OGG.',
        ],
      },
      {
        id: 'ts-scenes-saves',
        title: 'Broken Links, Stuck Dialogue & Save Failures',
        summary:
          'Use Step 3 and Step 5 Preflight checks to spot flow mistakes quickly.',
        bullets: [
          'Broken links / hidden choices: Verify target scenes exist, labels aren’t blank, and variable condition names match exactly.',
          'Stuck dialogue: Check before-dialogue character timing and avoid unintended scene loops.',
          'Saves won’t load: Saves are scoped to origin/browser profile; test ZIP/PWA builds on localhost or HTTPS rather than file://.',
        ],
      },
      {
        id: 'ts-export-pwa-mobile',
        title: 'HTML Export, PWA Install & Mobile Overflow',
        summary:
          'Final deployment checks for smooth playback on every device.',
        bullets: [
          'Oversized Single HTML: Switch to ZIP Package when raw media exceeds 40 MB and convert heavy WAV audio.',
          'PWA won’t install: Confirm HTTPS, 192×192 & 512×512 icons, and root serving for sw.js and manifest.webmanifest.',
          'Mobile overflow: Verify your chosen aspect ratio in Step 1 and check Phone preview inside the Layout Editor.',
        ],
      },
    ],
  },
  {
    id: 'best-practices',
    number: '13',
    shortTitle: 'Best Practices',
    title: 'Tips & Best Practices',
    intro:
      'Practical workflows to keep projects fast, readable, and easy to maintain.',
    cards: [
      {
        id: 'bp-planning',
        title: 'Media & Backup Discipline',
        summary:
          'Clean assets keep both the editor and final game responsive.',
        bullets: [
          'Lock your target resolution in Step 1 before sizing final backgrounds.',
          'Use PNG/WebP for transparent sprites, WebP/JPEG for scenes, and MP3/OGG for music.',
          'Keep dated .talebound.zip backups after major milestones.',
        ],
      },
      {
        id: 'bp-ux-qa',
        title: 'Readability, Variables & Final QA',
        summary:
          'Playtest from a fresh player’s perspective before publishing.',
        bullets: [
          'Maintain strong contrast between dialogue box background and text.',
          'Use short, consistent ASCII variable keys (e.g., has_key, trust_score).',
          'Test desktop and phone sizes, and enable offlineStrict when zero external traffic is required.',
        ],
      },
    ],
  },
];

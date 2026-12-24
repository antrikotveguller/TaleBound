import type {GuideSection} from './types';

export const GUIDE_SECTIONS_FR: GuideSection[] = [
  {
    id: 'about',
    number: '01',
    shortTitle: 'À propos',
    title: 'À propos de TaleBound',
    intro:
      'TaleBound est un studio local (local-first) permettant de créer des romans visuels interactifs et des récits à embranchements directement dans votre navigateur, sans coder.',
    diagram: 'workflow',
    diagramCaption: 'Flux de création en 5 étapes : Design Visuel, Menu Principal, Éditeur de Scènes, Résumé et Export.',
    cards: [
      {
        id: 'about-what',
        title: 'Qu’est-ce que TaleBound ?',
        summary:
          'Passez du scénario à un jeu web jouable entièrement sur votre appareil.',
        paragraphs: [
          'Un roman visuel associe décors, sprites de personnages, boîte de dialogue, musique et choix du joueur.',
          'Tout fonctionne en local dans votre navigateur : aucun compte ni envoi serveur. Vos projets et médias restent stockés dans IndexedDB.',
        ],
        bullets: [
          'Public cible : Scénaristes, illustrateurs, étudiants, équipes de game jam et créateurs indépendants.',
          'Genres possibles : Mystère, horreur, science-fiction, drame, comédie, modules pédagogiques et récits interactifs.',
          'Aucune synchronisation cloud intégrée ; les sauvegardes passent par des archives .talebound.zip.',
        ],
      },
      {
        id: 'about-core-features',
        title: 'Fonctionnalités Principales',
        summary:
          'Tous les outils actifs sont regroupés en cinq étapes guidées.',
        bullets: [
          '1. Design Visuel : Résolution et ratio (source unique), police, bordure/opacité, sélecteur de couleur intégré, son et vitesse machine à écrire.',
          '2. Menu Principal : Titre, fond, musique, splash d’intro, style des boutons, crédits et éditeur de placement X/Y/Z.',
          '3. Éditeur de Scènes : Scènes, dialogues, traductions, mouvement A→B et Dither Lab (15 algorithmes).',
          '4. Résumé et État : Vue d’ensemble du projet et audit média.',
          '5. Aperçu et Export : Lecteur complet, HTML unique, Paquet ZIP et Paquet PWA.',
        ],
        callouts: [
          {
            tone: 'info',
            title: 'Précision sur le périmètre',
            text: 'TaleBound exporte uniquement HTML unique, ZIP et PWA. Il n’existe pas de mode « HTML basé sur CDN », ni de compte cloud, ni d’éditeur de « Pièces/Salles » dans le menu.',
          },
        ],
      },
    ],
  },
  {
    id: 'getting-started',
    number: '02',
    shortTitle: 'Démarrage',
    title: 'Premiers Pas',
    intro:
      'Prenez en main l’interface, lancez votre projet et adoptez de bonnes habitudes de sauvegarde.',
    targetStep: 1,
    cards: [
      {
        id: 'gs-workspace',
        title: 'Espace de Travail et En-tête',
        summary:
          'Accédez aux sauvegardes, au guide, à l’Identité App (PWA), à la langue et au thème.',
        bullets: [
          'Navigation par étapes : passez librement des étapes 1 à 5 sans perte.',
          'Aperçu en direct : reflète instantanément vos réglages avec badge de résolution en lecture seule.',
          'Menu supérieur : export/import .talebound.zip ou .json, nouveau projet et plein écran.',
        ],
      },
      {
        id: 'gs-first-project',
        title: 'Parcours Conseillé',
        summary: 'Cinq étapes pour obtenir une première version jouable.',
        steps: [
          'Étape 1 (Design Visuel) : choisissez la résolution (1280×720, 16:9 par défaut), la police, les couleurs et le texte animé.',
          'Étape 2 (Menu Principal) : renseignez titre, sous-titre, fond et musique éventuelle.',
          'Étape 3 (Éditeur de Scènes) : créez la première scène, dialogues, personnages et choix.',
          'Étape 4 (Résumé et État) : vérifiez les médias manquants ou liens cassés.',
          'Étape 5 (Aperçu et Export) : testez intégralement et exportez.',
        ],
      },
      {
        id: 'gs-reopen',
        title: 'Sauvegarde et Réouverture',
        summary: 'Conservez une archive externe pour protéger votre travail.',
        bullets: [
          '.talebound.zip : contient le projet et tous les fichiers image/audio.',
          '.json : structure seule, sans médias.',
          'Sécurité multi-onglets : un onglet obsolète verrouille la sauvegarde automatique.',
        ],
      },
    ],
  },
  {
    id: 'visual-design',
    number: '03',
    shortTitle: 'Design Visuel',
    title: 'Design Visuel et Thème',
    intro:
      'L’étape 1 centralise la résolution, le ratio, la typographie, la boîte de dialogue, les couleurs et l’effet machine à écrire.',
    targetStep: 1,
    cards: [
      {
        id: 'vd-resolution',
        title: 'Résolution et Ratio (Source Unique)',
        summary: 'Aperçu, Menu et Exports lisent tous cette valeur unique.',
        bullets: [
          '1280 × 720 (16:9) — paysage par défaut.',
          '1600 × 900 (16:9) — paysage haute finesse.',
          '1920 × 1080 (16:9) — Full HD paysage.',
          '1080 × 1920 (9:16) — portrait mobile.',
          '1024 × 768 (4:3) — format rétro classique.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Les badges des étapes 2, 3 et 5 sont en lecture seule. Les anciennes cartes de modèles de genre ont été retirées.',
          },
        ],
      },
      {
        id: 'vd-typography-box',
        title: 'Polices, Bordures et Opacité',
        summary: '11 polices et 5 styles de cadre avec opacité réglable.',
        bullets: [
          'Polices : Pixelify Sans, Silkscreen, Courier Prime, Cormorant Garamond, Lora, Bricolage Grotesque, Nunito, Plus Jakarta Sans, JetBrains Mono, Chakra Petch et Noto Sans.',
          'Cadres : Pixel Stepped, Double Frame, Thin Solid, Rounded Soft et Minimal Flat.',
        ],
      },
      {
        id: 'vd-color-picker',
        title: 'Sélecteur de Couleur Intégré',
        summary: 'Interface sombre sur mesure à la place de la fenêtre système.',
        bullets: [
          'Édition HEX, RGB et HSL.',
          'Curseurs teinte/saturation/luminosité et palettes prêtes à l’emploi.',
          'Comparaison avant/après avec boutons Appliquer et Annuler explicites.',
          'Compatible téléphone, tablette et ordinateur.',
        ],
      },
      {
        id: 'vd-typewriter',
        title: 'Son et Vitesse Machine à Écrire',
        summary: 'Réglez le rythme d’affichage et les sons clavier.',
        bullets: [
          'Sons : aucun, machine à écrire classique, clavier doux, rétro 8-bit.',
          'Vitesses : lente (60 ms), moyenne (34 ms), rapide (16 ms) + réglage fin.',
        ],
      },
    ],
  },
  {
    id: 'main-menu',
    number: '04',
    shortTitle: 'Menu Principal',
    title: 'Design du Menu Principal',
    intro:
      'Configurez écran titre, fond, musique, boutons, crédits et positions X/Y/Z à l’étape 2.',
    targetStep: 2,
    diagram: 'coords',
    diagramCaption: 'Éditeur de placement : 9 points d’ancrage, X/Y (% / px / center) et Z (-100 à +100).',
    cards: [
      {
        id: 'mm-identity',
        title: 'Titre, Fond, Musique et Splash',
        summary: 'Soignez la première impression du jeu.',
        bullets: [
          'Titre et sous-titre adaptés à la langue du jeu.',
          'Fond glisser-déposer compatible Dither Lab.',
          'Musique déclenchée après la première interaction du joueur.',
          'Image d’intro (splash) optionnelle avec durée réglable.',
        ],
      },
      {
        id: 'mm-buttons',
        title: 'Actions et Style des Boutons',
        summary: 'Personnalisez les entrées intégrées et les crédits.',
        bullets: [
          'Actions : Jouer, Continuer, Nouvelle Partie, Charger, Sauvegarder, Galerie, Paramètres, À propos/Crédits et Quitter.',
          'Alignement, bordures et couleurs via le sélecteur intégré.',
        ],
        callouts: [
          {
            tone: 'info',
            text: 'Aucun éditeur de « Pièces » séparé n’existe dans le menu. Les emplacements de scène pour personnages se trouvent à l’étape 3.',
          },
        ],
      },
      {
        id: 'mm-layout-editor',
        title: 'Éditeur Visuel X/Y/Z, Règles et Alignement',
        summary: 'Placez les éléments par glisser-déposer ou coordonnées exactes.',
        bullets: [
          '9 ancrages, unités %, px ou center, couche Z de -100 à +100.',
          'Règles, guides et grille magnétique (8 / 10 / 16 / 20 / 25 / 40 / 50 px).',
          'Alignement multiple, verrouillage, visibilité, Annuler/Rétablir (40 pas) et aperçu mobile/tablette/bureau.',
        ],
      },
    ],
  },
  {
    id: 'scene-editor',
    number: '05',
    shortTitle: 'Scènes',
    title: 'Éditeur de Scènes',
    intro:
      'Créez vos scènes, ajoutez décors/audio, traduisez les dialogues et animez vos personnages.',
    targetStep: 3,
    cards: [
      {
        id: 'se-scenes',
        title: 'Gestion des Scènes et Langues',
        summary: 'Structure linéaire ou arborescente multilingue.',
        bullets: [
          'Ajouter, dupliquer, réordonner et supprimer des scènes.',
          'Création rapide de scènes enfants depuis un choix.',
          'Langues supplémentaires avec sélecteur boutons ou liste déroulante.',
        ],
      },
      {
        id: 'se-media-audio',
        title: 'Fonds, Audio et Dither Lab',
        summary: 'Stylisez vos visuels et gérez les pistes sonores.',
        bullets: [
          'Audio : continuer la piste, audio personnalisé ou muet.',
          'Option pixel-art pour un rendu net.',
          '15 algorithmes Dither (Bayer 2×2–16×16, Clustered Dot, Blue Noise, Floyd-Steinberg, Atkinson, JJN, Stucki, Sierra, Sierra Lite, Scanline, Random Grain) et palettes rétro.',
        ],
      },
      {
        id: 'se-characters',
        title: 'Personnages et Mouvement A→B',
        summary: 'Placez vos sprites et testez leurs transitions.',
        bullets: [
          'Emplacements intégrés (Gauche, Centre, Droite, Premier plan, Arrière-plan, Hors champ) ou personnalisés.',
          'Points A/B cliquables, synchro with-scene / before-dialogue et orientation auto / normal / flipped.',
          'Bouton Lecture/Arrêt pour tester le mouvement.',
        ],
      },
    ],
  },
  {
    id: 'branching',
    number: '06',
    shortTitle: 'Choix',
    title: 'Embranchements et Choix',
    intro:
      'Reliez les choix aux scènes et utilisez des variables pour conditionner le récit.',
    targetStep: 3,
    diagram: 'branching',
    diagramCaption: 'Seuls les choix non vides dont la condition est validée s’affichent.',
    cards: [
      {
        id: 'br-choices',
        title: 'Choix et Liens de Scènes',
        summary: 'Créez des chemins multiples vérifiés avant export.',
        bullets: [
          'Pointez vers une scène existante ou créez une scène enfant liée.',
          'Les choix vides ou non valides sont masqués automatiquement.',
        ],
      },
      {
        id: 'br-variables',
        title: 'Variables et Conditions',
        summary: 'Suivez les drapeaux et scores sans script.',
        bullets: [
          'Effets : set, add, toggle et clear.',
          'Opérateurs : truthy, eq, neq, gt, gte, lt et lte.',
        ],
        exampleLabel: 'Exemple',
        exampleText: 'Définissez "has_key" à true puis conditionnez « Ouvrir la porte » avec truthy.',
        code: `effect:   { variable: "has_key", op: "set", value: true }
condition:{ variable: "has_key", operator: "truthy" }`,
      },
    ],
  },
  {
    id: 'media',
    number: '07',
    shortTitle: 'Médias',
    title: 'Gestion des Médias',
    intro:
      'Formats acceptés, limites réelles et optimisation automatique.',
    cards: [
      {
        id: 'md-formats',
        title: 'Formats et Sécurité',
        summary: 'Images raster sûres et audio web standard uniquement.',
        bullets: [
          'Images : PNG, JPEG, WebP, GIF et AVIF.',
          'Audio : MP3, OGG, WAV, M4A, AAC, FLAC et WebM.',
          'SVG, SVGZ, HTML, XHTML et XML sont refusés par sécurité.',
          'Suppression EXIF/GPS/XMP/IPTC sur les formats pris en charge.',
        ],
      },
      {
        id: 'md-limits',
        title: 'Limites Techniques',
        summary: 'Seuils garantissant stabilité et performances.',
        bullets: [
          'Image max : 25 Mo. Audio max : 50 Mo (alerte WAV ≥ 3 Mo).',
          'Max 1 500 fichiers par projet.',
          'Alerte HTML unique au-delà de 40 Mo de médias bruts (ZIP conseillé).',
          'Les GIF animés et visuels pixel-art ne sont pas redimensionnés.',
        ],
      },
    ],
  },
  {
    id: 'save-system',
    number: '08',
    shortTitle: 'Sauvegarde',
    title: 'Système de Sauvegarde',
    intro:
      'Deux couches distinctes : sauvegarde du studio et emplacements joueur.',
    diagram: 'save-slots',
    diagramCaption: 'IndexedDB dédié au jeu : Empl. 0 (Auto) et Empl. 1–6 (Manuels).',
    cards: [
      {
        id: 'sv-player',
        title: 'Emplacements Joueur',
        summary: 'Même moteur dans le studio et dans les exports.',
        bullets: [
          '6 emplacements manuels (1–6) + 1 automatique (0).',
          'Conserve scène, progression du dialogue, variables et horodatage.',
        ],
        callouts: [
          {
            tone: 'warning',
            text: 'Les sauvegardes sont locales au navigateur. Effacer les données ou changer de domaine/appareil supprime l’accès aux parties.',
          },
        ],
      },
      {
        id: 'sv-studio',
        title: 'Sauvegarde Auto du Studio',
        summary: 'Enregistrement continu dans IndexedDB avec verrou anti-conflit.',
        bullets: [
          'Un onglet obsolète suspend l’autosauvegarde pour éviter d’écraser une version plus récente.',
          'Utilisez .talebound.zip pour vos transferts.',
        ],
      },
    ],
  },
  {
    id: 'preview-test',
    number: '09',
    shortTitle: 'Tests',
    title: 'Aperçu et Tests',
    intro:
      'Validez style, choix, audio et sauvegardes avant publication.',
    targetStep: 5,
    cards: [
      {
        id: 'pt-live',
        title: 'Aperçu en Direct et Résumé',
        summary: 'Contrôlez chaque changement et l’audit de l’étape 4.',
        bullets: [
          'Rendu temps réel des couleurs, polices, bordures et décors.',
          'L’étape 4 liste les compteurs et alertes.',
        ],
      },
      {
        id: 'pt-player',
        title: 'Lecteur Complet et Preflight',
        summary: 'Exécutez le jeu avec le moteur d’export réel.',
        steps: [
          'Lancez le jeu à l’étape 5.',
          'Testez menu, volume, vitesse du texte et embranchements.',
          'Créez une sauvegarde manuelle puis testez Charger/Continuer.',
          'Corrigez toute alerte Preflight avant export.',
        ],
      },
    ],
  },
  {
    id: 'export',
    number: '10',
    shortTitle: 'Export',
    title: 'Options d’Exportation',
    intro:
      'Trois formats réels : HTML unique, Paquet ZIP et Paquet PWA.',
    targetStep: 5,
    diagram: 'export-modes',
    diagramCaption: 'Les 3 modes disponibles. Aucun mode « HTML basé sur CDN » n’existe.',
    cards: [
      {
        id: 'ex-modes',
        title: 'HTML unique, ZIP et PWA',
        summary: 'Choisissez le format selon la taille et l’hébergement.',
        bullets: [
          'HTML unique (single-html) : médias intégrés en Base64 (ZIP conseillé > 40 Mo).',
          'Paquet ZIP (zip-package) : index.html + assets/, idéal pour itch.io et le web.',
          'Paquet PWA (pwa-package) : manifest.webmanifest, sw.js, offline.html optionnel et icônes.',
        ],
      },
      {
        id: 'ex-offline-fonts',
        title: 'Mode Hors Ligne Strict et Google Fonts',
        summary: 'Contrôlez les requêtes externes avec offlineStrict.',
        bullets: [
          'Désactivé (défaut) : charge Google Fonts avec repli système.',
          'Activé (offlineStrict / offlineStrictFonts) : supprime Google Fonts pour zéro requête externe.',
        ],
      },
    ],
  },
  {
    id: 'pwa',
    number: '11',
    shortTitle: 'PWA',
    title: 'Préparation PWA et Identité App',
    intro:
      'Configurez métadonnées, icônes, splash et cache pour rendre le jeu installable.',
    targetStep: 5,
    diagram: 'pwa-layers',
    diagramCaption: 'Trois couches PWA : Identité/Icônes, manifest.webmanifest et sw.js.',
    cards: [
      {
        id: 'pwa-identity',
        title: 'Identité de l’Application',
        summary: 'Accessible via l’en-tête ou la carte PWA de l’étape 5.',
        bullets: [
          'Nom (max 80), nom court (max 30, rec. ≤ 12), description (max 500), auteur (max 120).',
          'Couleurs de thème et de fond via le sélecteur intégré.',
          'Mode : standalone, fullscreen, minimal-ui ou browser. Orientation : any, landscape ou portrait.',
          'Le champ Catégorie a été retiré de l’interface.',
        ],
      },
      {
        id: 'pwa-icons',
        title: 'Icônes et Splash (9 emplacements)',
        summary: 'Les 3 icônes obligatoires suffisent pour la base ; zone sûre 80% pour maskable.',
        bullets: [
          'Obligatoires : favicon (64×64), icon-192 (192×192), icon-512 (512×512).',
          'Optionnels : favicon-16/32/48, apple-touch-icon (180×180), maskableIcon (512×512) et splashImage (1080×1920).',
        ],
      },
      {
        id: 'pwa-profiles',
        title: 'Profils, HTTPS et Cache',
        summary: 'Les Service Workers exigent HTTPS ou localhost.',
        bullets: [
          'Profils : standalone (40 Mo), offline-ready (80 Mo + polices hors ligne) et zip-package (sans invite).',
          'Ouvrir via file:// désactive les Service Workers.',
          'Incrémentez cacheVersion à chaque mise à jour.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    number: '12',
    shortTitle: 'Dépannage',
    title: 'Dépannage',
    intro:
      'Solutions rapides aux problèmes courants.',
    cards: [
      {
        id: 'ts-project-media',
        title: 'Projet, Images et Audio',
        summary: 'Vérifiez formats, références et politiques audio.',
        bullets: [
          'Projet impossible à ouvrir : archive .talebound.zip ou .json valide requise ; SVG/XML bloqués.',
          'Images absentes : vérifiez l’étape 4 ou Preflight et réimportez le fichier.',
          'Pas de son : cliquez une fois (autoplay bloqué) et privilégiez MP3/OGG.',
        ],
      },
      {
        id: 'ts-scenes-saves',
        title: 'Liens Cassés, Dialogue Bloqué et Sauvegardes',
        summary: 'Contrôlez le flux via l’étape 3 et Preflight.',
        bullets: [
          'Liens/choix absents : scènes cibles supprimées, texte vide ou variable inexacte.',
          'Dialogue figé : vérifiez before-dialogue et les boucles nextSceneId.',
          'Sauvegardes introuvables : liées à l’origine ; testez sur localhost ou HTTPS.',
        ],
      },
      {
        id: 'ts-export-pwa-mobile',
        title: 'Export HTML, PWA et Mobile',
        summary: 'Dernières vérifications avant diffusion.',
        bullets: [
          'HTML trop lourd : passez au ZIP au-delà de 40 Mo.',
          'PWA non installable : vérifiez HTTPS, icônes 192/512 et chemins sw.js/manifest.',
          'Débordement mobile : vérifiez le ratio (étape 1) et l’aperçu mobile de l’éditeur.',
        ],
      },
    ],
  },
  {
    id: 'best-practices',
    number: '13',
    shortTitle: 'Bonnes pratiques',
    title: 'Conseils et Bonnes Pratiques',
    intro:
      'Gardez des projets rapides, lisibles et faciles à maintenir.',
    cards: [
      {
        id: 'bp-planning',
        title: 'Organisation et Médias',
        summary: 'Optimisez vos fichiers dès le départ.',
        bullets: [
          'Fixez votre résolution à l’étape 1 avant de préparer vos décors.',
          'PNG/WebP pour sprites transparents, WebP/JPEG pour fonds, MP3/OGG pour musique.',
          'Conservez des sauvegardes .talebound.zip datées.',
        ],
      },
      {
        id: 'bp-ux-qa',
        title: 'Lisibilité, Variables et QA',
        summary: 'Testez comme un nouveau joueur.',
        bullets: [
          'Assurez un fort contraste entre fond de dialogue et texte.',
          'Nommez vos variables simplement (ex. has_key, trust_score).',
          'Testez ordinateur et mobile ; activez offlineStrict pour un usage 100% hors ligne.',
        ],
      },
    ],
  },
];

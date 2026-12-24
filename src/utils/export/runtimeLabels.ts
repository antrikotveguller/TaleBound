import {MAIN_MENU_FACTORY_DEFAULTS} from '../gameLanguages';

export interface ExportRuntimeLabels {
  defaultTitle: string;
  defaultStartBtn: string;
  defaultSettingsBtn: string;
  defaultCreditsBtn: string;
  settingsTitle: string;
  creditsTitleFallback: string;
  creditsAuthorLabel: string;
  creditsMediaLabel: string;
  creditsThanksLabel: string;
  volumeLabel: string;
  soundLabel: string;
  soundOn: string;
  soundOff: string;
  languageLabel: string;
  noCreditsEntered: string;
  unmute: string;
  mute: string;
  fullscreen: string;
  exitFullscreen: string;
  homeBtn: string;
  endedTitle: string;
  replayBtn: string;
  backToMenu: string;
  waitingMotion: string;
  prevScene: string;
  nextScene: string;
  finishStory: string;
  completeText: string;
  clickToComplete: string;
  clickToContinue: string;
  introSkipHint: string;
  backBtn: string;
  historyBtn: string;
  historyTitle: string;
  historyEmpty: string;
  autoPlay: string;
  autoPlayActive: string;
  skipRead: string;
  skipReadActive: string;
  menuBtn: string;
  systemMenuTitle: string;
  resumeBtn: string;
  saveBtn: string;
  loadBtn: string;
  saveLoadTitle: string;
  saveSuccess: string;
  loadSuccess: string;
  emptySlot: string;
  slotLabel: string;
  deleteSlot: string;
  textSpeedLabel: string;
  speedScene: string;
  speedSlow: string;
  speedMedium: string;
  speedFast: string;
  speedInstant: string;
  narratorLabel: string;
  choiceSelectedTag: string;
  restartBtn: string;
  closeBtn: string;
  continueBtn: string;
  newGameBtn: string;
  galleryBtn: string;
  galleryTitle: string;
  galleryEmpty: string;
  exitBtn: string;
  autoSaveLabel: string;
  exportSaveBtn: string;
  importSaveBtn: string;
  saveNamePlaceholder: string;
  overwriteTitle: string;
  overwriteConfirmText: string;
  confirmBtn: string;
  cancelBtn: string;
  storageNotice: string;
  importSuccess: string;
  importErrorInvalid: string;
  importErrorWrongGame: string;
  importErrorVersion: string;
  importErrorTooLarge: string;
  importErrorScene: string;
  saveOnlyInGame: string;
}

export const EXPORT_RUNTIME_LABELS: Record<string, ExportRuntimeLabels> = {
  tr: {
    defaultTitle: 'TaleBound Oyunu',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.tr.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.tr.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsButtonText,
    settingsTitle: 'Ayarlar',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsThanksLabel,
    volumeLabel: 'Ses Düzeyi',
    soundLabel: 'Ses Durumu',
    soundOn: 'Açık',
    soundOff: 'Sessiz',
    languageLabel: 'Oyun Dili',
    noCreditsEntered: 'Credits bilgisi henüz girilmedi.',
    unmute: 'Sesi Aç',
    mute: 'Sesi Kapat',
    fullscreen: 'Tam Ekran',
    exitFullscreen: 'Tam Ekrandan Çık',
    homeBtn: 'Ana Menü',
    endedTitle: 'Hikâye Tamamlandı',
    replayBtn: 'Baştan Oyna',
    backToMenu: 'Ana Menüye Dön',
    waitingMotion: 'Karakter hareketi tamamlanıyor...',
    prevScene: 'Önceki Sahne',
    nextScene: 'Sonraki Sahne',
    finishStory: 'Hikâyeyi Bitir',
    completeText: 'Metni Tamamla',
    clickToComplete: 'Tamamlamak için tıklayın',
    clickToContinue: 'İlerlemek için tıklayın',
    introSkipHint: 'Atlamak için tıklayın veya Esc tuşuna basın',
    backBtn: 'Geri',
    historyBtn: 'Geçmiş',
    historyTitle: 'Diyalog Geçmişi',
    historyEmpty: 'Henüz diyalog geçmişi yok.',
    autoPlay: 'Otomatik',
    autoPlayActive: 'Otomatik Açık',
    skipRead: 'Atla',
    skipReadActive: 'Okunanı Atla',
    menuBtn: 'Menü',
    systemMenuTitle: 'Oyun Menüsü',
    resumeBtn: 'Devam Et',
    saveBtn: 'Kaydet',
    loadBtn: 'Yükle',
    saveLoadTitle: 'Kayıt Yuvaları',
    saveSuccess: 'Oyun {slot}. yuvaya kaydedildi.',
    loadSuccess: '{slot}. yuvadan yüklendi.',
    emptySlot: 'Boş Yuva',
    slotLabel: 'Yuva {slot}',
    deleteSlot: 'Sil',
    textSpeedLabel: 'Metin Hızı',
    speedScene: 'Sahne',
    speedSlow: 'Yavaş',
    speedMedium: 'Orta',
    speedFast: 'Hızlı',
    speedInstant: 'Anlık',
    narratorLabel: 'Anlatıcı',
    choiceSelectedTag: 'Seçim',
    restartBtn: 'Baştan Başlat',
    closeBtn: 'Kapat',
    continueBtn: 'Devam Et',
    newGameBtn: 'Yeni Oyun',
    galleryBtn: 'Galeri',
    galleryTitle: 'Görsel Galeri',
    galleryEmpty: 'Henüz galeride görsel yok.',
    exitBtn: 'Çıkış',
    autoSaveLabel: 'Otomatik Kayıt',
    exportSaveBtn: 'JSON İndir',
    importSaveBtn: 'JSON Yükle',
    saveNamePlaceholder: 'Kayıt adı (isteğe bağlı)',
    overwriteTitle: 'Kaydın Üzerine Yaz',
    overwriteConfirmText: '{slot}. yuvada kayıtlı bir oyun var. Üzerine yazılsın mı?',
    confirmBtn: 'Onayla',
    cancelBtn: 'Vazgeç',
    storageNotice: 'Tarayıcı depolaması temizlenebilir. Önemli kayıtları JSON olarak indirmenizi öneririz.',
    importSuccess: 'Kayıt dosyası yüklendi.',
    importErrorInvalid: 'Geçersiz veya bozuk kayıt dosyası.',
    importErrorWrongGame: 'Bu kayıt dosyası başka bir oyuna ait.',
    importErrorVersion: 'Desteklenmeyen kayıt dosyası sürümü.',
    importErrorTooLarge: 'Kayıt dosyası izin verilen boyut sınırını aşıyor.',
    importErrorScene: 'Kayıt dosyasındaki sahne bu oyunda bulunamadı.',
    saveOnlyInGame: 'Kayıt işlemi yalnızca oyun oynanırken yapılabilir.',
  },
  az: {
    defaultTitle: 'TaleBound Oyunu',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.az.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.az.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.az.creditsButtonText,
    settingsTitle: 'Parametrlər',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.az.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.az.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.az.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.az.creditsThanksLabel,
    volumeLabel: 'Səs Səviyyəsi',
    soundLabel: 'Səs',
    soundOn: 'Açıq',
    soundOff: 'Səssiz',
    languageLabel: 'Oyun Dili',
    noCreditsEntered: 'Müəlliflər barədə məlumat hələ daxil edilməyib.',
    unmute: 'Səsi Aç',
    mute: 'Səsi Bağla',
    fullscreen: 'Tam Ekran',
    exitFullscreen: 'Tam Ekrandan Çıx',
    homeBtn: 'Əsas Menyu',
    endedTitle: 'Hekayə Tamamlandı',
    replayBtn: 'Başdan Oyna',
    backToMenu: 'Əsas Menyuya Qayıt',
    waitingMotion: 'Personaj hərəkəti tamamlanır...',
    prevScene: 'Əvvəlki Səhnə',
    nextScene: 'Növbəti Səhnə',
    finishStory: 'Hekayəni Bitir',
    completeText: 'Mətni Tamamla',
    clickToComplete: 'Tamamlamaq üçün klikləyin',
    clickToContinue: 'Davam etmək üçün klikləyin',
    introSkipHint: 'Keçmək üçün klikləyin və ya ESC düyməsini basın',
    backBtn: 'Geri',
    historyBtn: 'Tarixçə',
    historyTitle: 'Dialoq Tarixçəsi',
    historyEmpty: 'Hələ dialoq tarixçəsi yoxdur.',
    autoPlay: 'Avtomatik',
    autoPlayActive: 'Avtomatik Açıq',
    skipRead: 'Keç',
    skipReadActive: 'Oxunanı Keç',
    menuBtn: 'Menyu',
    systemMenuTitle: 'Oyun Menyusu',
    resumeBtn: 'Davam Et',
    saveBtn: 'Yadda Saxla',
    loadBtn: 'Yüklə',
    saveLoadTitle: 'Yaddaş Yuvaları',
    saveSuccess: 'Oyun {slot}. yuvada yadda saxlanıldı.',
    loadSuccess: '{slot}. yuvadan yükləndi.',
    emptySlot: 'Boş Yuva',
    slotLabel: 'Yuva {slot}',
    deleteSlot: 'Sil',
    textSpeedLabel: 'Mətn Sürəti',
    speedScene: 'Səhnə',
    speedSlow: 'Yavaş',
    speedMedium: 'Orta',
    speedFast: 'Sürətli',
    speedInstant: 'Ani',
    narratorLabel: 'Təhkiyəçi',
    choiceSelectedTag: 'Seçim',
    restartBtn: 'Başdan Başlat',
    closeBtn: 'Bağla',
    continueBtn: 'Davam Et',
    newGameBtn: 'Yeni Oyun',
    galleryBtn: 'Qalereya',
    galleryTitle: 'Şəkil Qalereyası',
    galleryEmpty: 'Qalereyada hələ şəkil yoxdur.',
    exitBtn: 'Çıxış',
    autoSaveLabel: 'Avtomatik Yaddaş',
    exportSaveBtn: 'JSON Endir',
    importSaveBtn: 'JSON Yüklə',
    saveNamePlaceholder: 'Yaddaş adı (istəyə bağlı)',
    overwriteTitle: 'Yaddaşı Əvəz Et',
    overwriteConfirmText: '{slot}. yuvada oyun var. Üzərinə yazılsın?',
    confirmBtn: 'Təsdiqlə',
    cancelBtn: 'Ləğv Et',
    storageNotice: 'Brauzer yaddaşı təmizlənə bilər. Vacib yaddaşları JSON kimi endirməyiniz tövsiyə olunur.',
    importSuccess: 'Yaddaş faylı yükləndi.',
    importErrorInvalid: 'Yanlış və ya zədələnmiş yaddaş faylı.',
    importErrorWrongGame: 'Bu yaddaş faylı başqa oyuna aiddir.',
    importErrorVersion: 'Dəstəklənməyən yaddaş faylı versiyası.',
    importErrorTooLarge: 'Yaddaş faylı icazə verilən ölçü həddini aşır.',
    importErrorScene: 'Yaddaş faylındakı səhnə bu oyunda tapılmadı.',
    saveOnlyInGame: 'Yadda saxlama yalnız oyun oynanılarkən mümkündür.',
  },
  en: {
    defaultTitle: 'TaleBound Game',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.en.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.en.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.en.creditsButtonText,
    settingsTitle: 'Settings',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.en.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.en.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.en.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.en.creditsThanksLabel,
    volumeLabel: 'Volume',
    soundLabel: 'Sound',
    soundOn: 'On',
    soundOff: 'Muted',
    languageLabel: 'Game Language',
    noCreditsEntered: 'No credits entered yet.',
    unmute: 'Unmute',
    mute: 'Mute',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    homeBtn: 'Main Menu',
    endedTitle: 'Story Complete',
    replayBtn: 'Play Again',
    backToMenu: 'Back to Main Menu',
    waitingMotion: 'Character movement in progress...',
    prevScene: 'Previous Scene',
    nextScene: 'Next Scene',
    finishStory: 'Finish Story',
    completeText: 'Complete Text',
    clickToComplete: 'Click to complete',
    clickToContinue: 'Click to continue',
    introSkipHint: 'Click anywhere or press Esc to skip',
    backBtn: 'Back',
    historyBtn: 'History',
    historyTitle: 'Dialogue History',
    historyEmpty: 'No dialogue history yet.',
    autoPlay: 'Auto',
    autoPlayActive: 'Auto On',
    skipRead: 'Skip',
    skipReadActive: 'Skip Read',
    menuBtn: 'Menu',
    systemMenuTitle: 'Game Menu',
    resumeBtn: 'Resume',
    saveBtn: 'Save',
    loadBtn: 'Load',
    saveLoadTitle: 'Save Slots',
    saveSuccess: 'Saved to slot {slot}.',
    loadSuccess: 'Loaded slot {slot}.',
    emptySlot: 'Empty Slot',
    slotLabel: 'Slot {slot}',
    deleteSlot: 'Delete',
    textSpeedLabel: 'Text Speed',
    speedScene: 'Scene',
    speedSlow: 'Slow',
    speedMedium: 'Medium',
    speedFast: 'Fast',
    speedInstant: 'Instant',
    narratorLabel: 'Narrator',
    choiceSelectedTag: 'Choice',
    restartBtn: 'Restart Story',
    closeBtn: 'Close',
    continueBtn: 'Continue',
    newGameBtn: 'New Game',
    galleryBtn: 'Gallery',
    galleryTitle: 'Image Gallery',
    galleryEmpty: 'No gallery images yet.',
    exitBtn: 'Exit',
    autoSaveLabel: 'Auto-Save',
    exportSaveBtn: 'Export JSON',
    importSaveBtn: 'Import JSON',
    saveNamePlaceholder: 'Save name (optional)',
    overwriteTitle: 'Overwrite Save',
    overwriteConfirmText: 'Slot {slot} already has a save. Overwrite it?',
    confirmBtn: 'Overwrite',
    cancelBtn: 'Cancel',
    storageNotice: 'Browser storage may be cleared. Export important saves as JSON backups.',
    importSuccess: 'Save file loaded.',
    importErrorInvalid: 'Invalid or corrupted save file.',
    importErrorWrongGame: 'This save file belongs to a different game.',
    importErrorVersion: 'Unsupported save format version.',
    importErrorTooLarge: 'Save file exceeds the maximum allowed size.',
    importErrorScene: 'The scene referenced by this save does not exist.',
    saveOnlyInGame: 'You can save only while playing the game.',
  },
  es: {
    defaultTitle: 'Juego TaleBound',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.es.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.es.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.es.creditsButtonText,
    settingsTitle: 'Ajustes',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.es.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.es.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.es.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.es.creditsThanksLabel,
    volumeLabel: 'Volumen',
    soundLabel: 'Sonido',
    soundOn: 'Activado',
    soundOff: 'Silenciado',
    languageLabel: 'Idioma del juego',
    noCreditsEntered: 'Aún no se han ingresado créditos.',
    unmute: 'Activar sonido',
    mute: 'Silenciar',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    homeBtn: 'Menú principal',
    endedTitle: 'Historia completada',
    replayBtn: 'Jugar de nuevo',
    backToMenu: 'Volver al menú principal',
    waitingMotion: 'Movimiento del personaje en curso...',
    prevScene: 'Escena anterior',
    nextScene: 'Siguiente escena',
    finishStory: 'Finalizar historia',
    completeText: 'Completar texto',
    clickToComplete: 'Haz clic para completar',
    clickToContinue: 'Haz clic para continuar',
    introSkipHint: 'Haz clic o pulsa Esc para omitir',
    backBtn: 'Atrás',
    historyBtn: 'Historial',
    historyTitle: 'Historial de diálogo',
    historyEmpty: 'Aún no hay historial de diálogo.',
    autoPlay: 'Auto',
    autoPlayActive: 'Auto activo',
    skipRead: 'Saltar',
    skipReadActive: 'Saltar leído',
    menuBtn: 'Menú',
    systemMenuTitle: 'Menú del juego',
    resumeBtn: 'Continuar',
    saveBtn: 'Guardar',
    loadBtn: 'Cargar',
    saveLoadTitle: 'Ranuras de guardado',
    saveSuccess: 'Guardado en la ranura {slot}.',
    loadSuccess: 'Cargado desde la ranura {slot}.',
    emptySlot: 'Ranura vacía',
    slotLabel: 'Ranura {slot}',
    deleteSlot: 'Eliminar',
    textSpeedLabel: 'Velocidad del texto',
    speedScene: 'Escena',
    speedSlow: 'Lento',
    speedMedium: 'Medio',
    speedFast: 'Rápido',
    speedInstant: 'Instantáneo',
    narratorLabel: 'Narrador',
    choiceSelectedTag: 'Elección',
    restartBtn: 'Reiniciar historia',
    closeBtn: 'Cerrar',
    continueBtn: 'Continuar',
    newGameBtn: 'Nuevo juego',
    galleryBtn: 'Galería',
    galleryTitle: 'Galería de imágenes',
    galleryEmpty: 'Aún no hay imágenes en la galería.',
    exitBtn: 'Salir',
    autoSaveLabel: 'Autoguardado',
    exportSaveBtn: 'Exportar JSON',
    importSaveBtn: 'Importar JSON',
    saveNamePlaceholder: 'Nombre del guardado (opcional)',
    overwriteTitle: 'Sobrescribir guardado',
    overwriteConfirmText: 'La ranura {slot} ya tiene un guardado. ¿Sobrescribir?',
    confirmBtn: 'Confirmar',
    cancelBtn: 'Cancelar',
    storageNotice: 'El almacenamiento del navegador puede borrarse. Exporta copias JSON.',
    importSuccess: 'Archivo de guardado cargado.',
    importErrorInvalid: 'Archivo de guardado inválido o dañado.',
    importErrorWrongGame: 'Este guardado pertenece a otro juego.',
    importErrorVersion: 'Versión de guardado no compatible.',
    importErrorTooLarge: 'El archivo supera el tamaño máximo permitido.',
    importErrorScene: 'La escena de este guardado no existe en el juego.',
    saveOnlyInGame: 'Solo puedes guardar mientras juegas.',
  },
  fr: {
    defaultTitle: 'Jeu TaleBound',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.fr.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.fr.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsButtonText,
    settingsTitle: 'Paramètres',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsThanksLabel,
    volumeLabel: 'Volume',
    soundLabel: 'Son',
    soundOn: 'Activé',
    soundOff: 'Muet',
    languageLabel: 'Langue du jeu',
    noCreditsEntered: 'Aucun crédit saisi pour le moment.',
    unmute: 'Activer le son',
    mute: 'Couper le son',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    homeBtn: 'Menu principal',
    endedTitle: 'Histoire terminée',
    replayBtn: 'Rejouer',
    backToMenu: 'Retour au menu principal',
    waitingMotion: 'Déplacement du personnage en cours...',
    prevScene: 'Scène précédente',
    nextScene: 'Scène suivante',
    finishStory: 'Terminer l’histoire',
    completeText: 'Compléter le texte',
    clickToComplete: 'Cliquer pour compléter',
    clickToContinue: 'Cliquer pour continuer',
    introSkipHint: 'Cliquez ou appuyez sur Échap pour passer',
    backBtn: 'Retour',
    historyBtn: 'Historique',
    historyTitle: 'Historique des dialogues',
    historyEmpty: 'Aucun dialogue enregistré.',
    autoPlay: 'Auto',
    autoPlayActive: 'Auto activé',
    skipRead: 'Passer',
    skipReadActive: 'Passer le lu',
    menuBtn: 'Menu',
    systemMenuTitle: 'Menu du jeu',
    resumeBtn: 'Reprendre',
    saveBtn: 'Sauvegarder',
    loadBtn: 'Charger',
    saveLoadTitle: 'Emplacements',
    saveSuccess: 'Enregistré dans l’emplacement {slot}.',
    loadSuccess: 'Emplacement {slot} chargé.',
    emptySlot: 'Emplacement vide',
    slotLabel: 'Emplacement {slot}',
    deleteSlot: 'Supprimer',
    textSpeedLabel: 'Vitesse du texte',
    speedScene: 'Scène',
    speedSlow: 'Lent',
    speedMedium: 'Moyen',
    speedFast: 'Rapide',
    speedInstant: 'Instantané',
    narratorLabel: 'Narrateur',
    choiceSelectedTag: 'Choix',
    restartBtn: 'Recommencer',
    closeBtn: 'Fermer',
    continueBtn: 'Continuer',
    newGameBtn: 'Nouvelle partie',
    galleryBtn: 'Galerie',
    galleryTitle: 'Galerie d’images',
    galleryEmpty: 'Aucune image dans la galerie.',
    exitBtn: 'Quitter',
    autoSaveLabel: 'Sauvegarde auto',
    exportSaveBtn: 'Exporter JSON',
    importSaveBtn: 'Importer JSON',
    saveNamePlaceholder: 'Nom de sauvegarde (optionnel)',
    overwriteTitle: 'Écraser la sauvegarde',
    overwriteConfirmText: 'L’emplacement {slot} contient déjà une partie. Écraser ?',
    confirmBtn: 'Confirmer',
    cancelBtn: 'Annuler',
    storageNotice: 'Le stockage du navigateur peut être effacé. Exportez vos sauvegardes en JSON.',
    importSuccess: 'Sauvegarde importée.',
    importErrorInvalid: 'Fichier de sauvegarde invalide ou corrompu.',
    importErrorWrongGame: 'Cette sauvegarde appartient à un autre jeu.',
    importErrorVersion: 'Version de sauvegarde non prise en charge.',
    importErrorTooLarge: 'Le fichier dépasse la taille maximale autorisée.',
    importErrorScene: 'La scène référencée n’existe pas dans ce jeu.',
    saveOnlyInGame: 'La sauvegarde n’est disponible qu’en cours de partie.',
  },
  ja: {
    defaultTitle: 'TaleBound ゲーム',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.ja.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.ja.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsButtonText,
    settingsTitle: '設定',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsThanksLabel,
    volumeLabel: '音量',
    soundLabel: 'サウンド',
    soundOn: 'オン',
    soundOff: 'ミュート',
    languageLabel: 'ゲーム言語',
    noCreditsEntered: 'クレジットはまだ入力されていません。',
    unmute: 'ミュート解除',
    mute: 'ミュート',
    fullscreen: '全画面表示',
    exitFullscreen: '全画面解除',
    homeBtn: 'メインメニュー',
    endedTitle: 'ストーリー完了',
    replayBtn: '最初からやり直す',
    backToMenu: 'メインメニューへ',
    waitingMotion: 'キャラクター移動中...',
    prevScene: '前のシーン',
    nextScene: '次のシーン',
    finishStory: 'ストーリーを終える',
    completeText: 'テキストを完了',
    clickToComplete: 'クリックして全文表示',
    clickToContinue: 'クリックして進む',
    introSkipHint: 'クリックまたは Esc キーでスキップ',
    backBtn: '戻る',
    historyBtn: '履歴',
    historyTitle: '会話ログ',
    historyEmpty: '会話履歴はまだありません。',
    autoPlay: 'オート',
    autoPlayActive: 'オート再生中',
    skipRead: 'スキップ',
    skipReadActive: '既読スキップ',
    menuBtn: 'メニュー',
    systemMenuTitle: 'ゲームメニュー',
    resumeBtn: 'ゲームに戻る',
    saveBtn: 'セーブ',
    loadBtn: 'ロード',
    saveLoadTitle: 'セーブデータ',
    saveSuccess: 'スロット {slot} に保存しました。',
    loadSuccess: 'スロット {slot} を読み込みました。',
    emptySlot: '空きスロット',
    slotLabel: 'スロット {slot}',
    deleteSlot: '削除',
    textSpeedLabel: '文字表示速度',
    speedScene: 'シーン既定',
    speedSlow: '遅い',
    speedMedium: '普通',
    speedFast: '速い',
    speedInstant: '瞬間',
    narratorLabel: 'ナレーション',
    choiceSelectedTag: '選択',
    restartBtn: '最初から始める',
    closeBtn: '閉じる',
    continueBtn: 'つづきから',
    newGameBtn: 'はじめから',
    galleryBtn: 'ギャラリー',
    galleryTitle: 'ギャラリー',
    galleryEmpty: 'ギャラリー画像はまだありません。',
    exitBtn: '終了',
    autoSaveLabel: 'オートセーブ',
    exportSaveBtn: 'JSON書き出し',
    importSaveBtn: 'JSON読み込み',
    saveNamePlaceholder: 'セーブ名（任意）',
    overwriteTitle: '上書き確認',
    overwriteConfirmText: 'スロット {slot} のデータを上書きしますか？',
    confirmBtn: '上書きする',
    cancelBtn: 'キャンセル',
    storageNotice: 'ブラウザのデータは消去される場合があります。JSON書き出しをおすすめします。',
    importSuccess: 'セーブファイルを読み込みました。',
    importErrorInvalid: '無効または破損したセーブファイルです。',
    importErrorWrongGame: '別のゲームのセーブファイルです。',
    importErrorVersion: '未対応のセーブ形式バージョンです。',
    importErrorTooLarge: 'ファイルサイズが上限を超えています。',
    importErrorScene: '参照されているシーンが見つかりません。',
    saveOnlyInGame: 'セーブはプレイ中のみ利用できます。',
  },
  ru: {
    defaultTitle: 'Игра TaleBound',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.ru.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.ru.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsButtonText,
    settingsTitle: 'Настройки',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsThanksLabel,
    volumeLabel: 'Громкость',
    soundLabel: 'Звук',
    soundOn: 'Вкл.',
    soundOff: 'Выкл.',
    languageLabel: 'Язык игры',
    noCreditsEntered: 'Титры ещё не заполнены.',
    unmute: 'Включить звук',
    mute: 'Без звука',
    fullscreen: 'Полный экран',
    exitFullscreen: 'Выйти из полного экрана',
    homeBtn: 'Главное меню',
    endedTitle: 'История завершена',
    replayBtn: 'Играть снова',
    backToMenu: 'В главное меню',
    waitingMotion: 'Движение персонажа...',
    prevScene: 'Предыдущая сцена',
    nextScene: 'Следующая сцена',
    finishStory: 'Завершить историю',
    completeText: 'Показать весь текст',
    clickToComplete: 'Нажмите, чтобы завершить текст',
    clickToContinue: 'Нажмите, чтобы продолжить',
    introSkipHint: 'Нажмите или клавишу Esc для пропуска',
    backBtn: 'Назад',
    historyBtn: 'История',
    historyTitle: 'История диалогов',
    historyEmpty: 'История диалогов пока пуста.',
    autoPlay: 'Авто',
    autoPlayActive: 'Авто вкл.',
    skipRead: 'Пропуск',
    skipReadActive: 'Пропуск прочит.',
    menuBtn: 'Меню',
    systemMenuTitle: 'Меню игры',
    resumeBtn: 'Продолжить',
    saveBtn: 'Сохранить',
    loadBtn: 'Загрузить',
    saveLoadTitle: 'Слоты сохранения',
    saveSuccess: 'Сохранено в слот {slot}.',
    loadSuccess: 'Загружено из слота {slot}.',
    emptySlot: 'Пустой слот',
    slotLabel: 'Слот {slot}',
    deleteSlot: 'Удалить',
    textSpeedLabel: 'Скорость текста',
    speedScene: 'По сцене',
    speedSlow: 'Медленно',
    speedMedium: 'Средне',
    speedFast: 'Быстро',
    speedInstant: 'Мгновенно',
    narratorLabel: 'Рассказчик',
    choiceSelectedTag: 'Выбор',
    restartBtn: 'Начать заново',
    closeBtn: 'Закрыть',
    continueBtn: 'Продолжить',
    newGameBtn: 'Новая игра',
    galleryBtn: 'Галерея',
    galleryTitle: 'Галерея изображений',
    galleryEmpty: 'В галерее пока нет изображений.',
    exitBtn: 'Выход',
    autoSaveLabel: 'Автосохранение',
    exportSaveBtn: 'Экспорт JSON',
    importSaveBtn: 'Импорт JSON',
    saveNamePlaceholder: 'Название сохранения (необязательно)',
    overwriteTitle: 'Перезаписать сохранение',
    overwriteConfirmText: 'В слоте {slot} уже есть сохранение. Перезаписать?',
    confirmBtn: 'Подтвердить',
    cancelBtn: 'Отмена',
    storageNotice: 'Хранилище браузера может быть очищено. Экспортируйте важные сохранения в JSON.',
    importSuccess: 'Файл сохранения загружен.',
    importErrorInvalid: 'Некорректный или повреждённый файл сохранения.',
    importErrorWrongGame: 'Это сохранение от другой игры.',
    importErrorVersion: 'Неподдерживаемая версия формата сохранения.',
    importErrorTooLarge: 'Файл превышает допустимый размер.',
    importErrorScene: 'Указанная сцена не найдена в этой игре.',
    saveOnlyInGame: 'Сохранение доступно только во время игры.',
  },
};

let cachedFactoryAliases: Record<string, string[]> | null = null;

export function buildFactoryMenuAliasesMap(): Record<string, string[]> {
  if (cachedFactoryAliases) return cachedFactoryAliases;
  cachedFactoryAliases = {
    startButtonText: Array.from(
      new Set([
        ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.startButtonText),
        'Oyuna Basla',
      ]),
    ),
    settingsButtonText: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.settingsButtonText)),
    ),
    creditsButtonText: Array.from(
      new Set([
        ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsButtonText),
        'Künye',
      ]),
    ),
    creditsTitle: Array.from(
      new Set([
        ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsTitle),
        'Künye',
      ]),
    ),
    creditsAuthorLabel: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsAuthorLabel)),
    ),
    creditsMediaLabel: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsMediaLabel)),
    ),
    creditsThanksLabel: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsThanksLabel)),
    ),
  };
  return cachedFactoryAliases;
}

export function resolveExportRuntimeLabels(code: string | undefined): ExportRuntimeLabels {
  const clean = typeof code === 'string' ? code.trim().toLowerCase() : '';
  if (clean && Object.prototype.hasOwnProperty.call(EXPORT_RUNTIME_LABELS, clean)) {
    return EXPORT_RUNTIME_LABELS[clean];
  }
  // Controlled Turkish fallback for unknown or legacy removed language codes.
  return EXPORT_RUNTIME_LABELS.tr;
}

export function resolveExportGameLanguage(
  rawLang: unknown,
  additionalLanguages?: readonly {code: string}[],
): string {
  const candidate = typeof rawLang === 'string' ? rawLang.trim().toLowerCase() : '';
  if (
    !candidate ||
    candidate === '__proto__' ||
    candidate === 'constructor' ||
    candidate === 'prototype'
  ) {
    return 'tr';
  }
  if (Object.prototype.hasOwnProperty.call(EXPORT_RUNTIME_LABELS, candidate)) {
    return candidate;
  }
  if (Array.isArray(additionalLanguages)) {
    for (const item of additionalLanguages) {
      if (item && typeof item.code === 'string' && item.code.trim().toLowerCase() === candidate) {
        return candidate;
      }
    }
  }
  return 'tr';
}

export function getFallbackExportSlug(rawLang: unknown): string {
  const lang = resolveExportGameLanguage(rawLang);
  if (lang === 'tr' || lang === 'az') return 'talebound-oyunu';
  if (lang === 'es') return 'juego-talebound';
  if (lang === 'fr') return 'jeu-talebound';
  return 'talebound-game';
}

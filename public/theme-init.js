(function () {
  try {
    var root = document.documentElement;
    root.dataset.tbBooting = '1';
    var theme = window.localStorage.getItem('talebound_ui_theme');
    // Keep darkMap in sync with UI_THEMES in src/utils/uiThemes.ts
    var darkMap = {
      dark: true,
      light: false,
      'warm-earth': true,
      'ghibli-meadow': false,
      'sakura-breeze': false,
      'moonlit-lavender': false,
      'sunlit-apricot': false,
      'seafoam-harbor': false,
    };
    if (theme && Object.prototype.hasOwnProperty.call(darkMap, theme)) {
      root.dataset.uiTheme = theme;
      root.classList.toggle('dark', darkMap[theme]);
    }
    var lang = window.localStorage.getItem('talebound_manual_ui_language');
    var activeLangs = {'tr':1, 'az':1, 'en':1, 'es':1, 'fr':1, 'ru':1, 'ja':1};
    var resolved = '';
    if (lang && typeof lang === 'string') {
      var clean = lang.trim().toLowerCase().replace(/_/g, '-');
      var base = clean.split('-')[0];
      if (activeLangs[base]) resolved = base;
    }
    if (!resolved && typeof navigator !== 'undefined' && navigator) {
      var candidates = (navigator.languages && navigator.languages.length) ? navigator.languages : (navigator.language ? [navigator.language] : []);
      for (var i = 0; i < candidates.length; i++) {
        var entry = candidates[i];
        if (entry && typeof entry === 'string') {
          var candBase = entry.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
          if (activeLangs[candBase]) {
            resolved = candBase;
            break;
          }
        }
      }
    }
    root.lang = resolved || 'tr';
    root.dir = 'ltr';
  } catch (e) {}
})();

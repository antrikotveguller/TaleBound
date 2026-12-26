/**
 * Export runtime section 2: viewport fitting, fullscreen, localized labels,
 * scene branching router, Web Audio typewriter synth, BGM sync, HUD, and intro timing.
 */
export const RUNTIME_MEDIA_AND_ROUTING_JS = `      stage.style.width = res.width + 'px';
      stage.style.height = res.height + 'px';
      stage.style.fontFamily = tbFontStack(theme.fontFamily || 'Pixelify Sans');

      function isFsActive() {
        return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      }

      function fitStage() {
        var pad = isFsActive() ? 16 : 24;
        var availW = Math.max(120, viewportEl.clientWidth - pad);
        var availH = Math.max(120, viewportEl.clientHeight - pad);
        var scale = Math.min(availW / res.width, availH / res.height);
        stageFrame.style.width = Math.max(1, Math.round(res.width * scale)) + 'px';
        stageFrame.style.height = Math.max(1, Math.round(res.height * scale)) + 'px';
        stage.style.transform = 'scale(' + scale + ')';
      }

      fitStage();
      var fitStageRafId = 0;
      function scheduleFitStage() {
        if (fitStageRafId) return;
        fitStageRafId = window.requestAnimationFrame(function () {
          fitStageRafId = 0;
          fitStage();
        });
      }
      window.addEventListener('resize', scheduleFitStage);

      var primaryLang = DATA.gameLanguage || 'tr';
      var languages = Array.isArray(DATA.languages) && DATA.languages.length > 0
        ? DATA.languages
        : [{ code: primaryLang, name: (primaryLang === 'en' ? 'English' : 'Türkçe') }];
      var switcherLayout = DATA.languageSwitcherLayout === 'dropdown' ? 'dropdown' : 'buttons';
      var initAudio = DATA.audioSettings || {};
      var initVolume = typeof initAudio.volume === 'number'
        ? Math.max(0, Math.min(100, Math.round(initAudio.volume)))
        : 80;

      var gameKey = (typeof DATA.gameKey === 'string' && DATA.gameKey) ? DATA.gameKey : 'talebound_default';
      var gameId = (typeof DATA.gameId === 'string' && DATA.gameId) ? DATA.gameId : gameKey;
      var gameVersion = (typeof DATA.gameVersion === 'string' && DATA.gameVersion) ? DATA.gameVersion : '1.0.0';
      var VN_SAVE_KEY = 'talebound_vn_saves_' + gameKey;
      var VN_SAVE_DB_NAME = 'talebound_vn_saves_db_' + gameKey;
      var VN_SAVE_STORE = 'slots';
      var VN_READ_KEY = 'talebound_vn_read_' + gameKey;
      var VN_PREFS_KEY = 'talebound_vn_prefs_' + gameKey;
      var VN_AUTO_SAVE_SLOT = 0;
      var VN_SAVE_SLOTS = 6;
      var VN_SAVE_FORMAT = 'talebound-vn-save';
      var VN_SAVE_FORMAT_VERSION = 1;
      var VN_MAX_SAVE_FILE_BYTES = 512 * 1024;
      var VN_MAX_LOG = 200;
      var VN_POST_COMPLETE_GUARD_MS = 180;

      function tbStorageGet(k) {
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            return window.localStorage.getItem(k);
          }
        } catch (e) {}
        return null;
      }

      function tbStorageSet(k, v) {
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(k, v);
          }
        } catch (e) {}
      }

      function tbIsSafeVarKey(name) {
        if (typeof name !== 'string') return false;
        var t = name.trim();
        return t.length > 0 && t.length <= 64 && t !== '__proto__' && t !== 'constructor' && t !== 'prototype';
      }

      function tbSanitizeVars(raw) {
        var out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
        var keys = Object.keys(raw);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (!tbIsSafeVarKey(k)) continue;
          var v = raw[k];
          if (typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && isFinite(v))) {
            out[k.trim()] = v;
          }
        }
        return out;
      }

      function tbEvalCondition(variables, condition) {
        if (!condition || !tbIsSafeVarKey(condition.variable)) return true;
        var key = condition.variable.trim();
        var actual = tbHasOwn(variables, key) ? variables[key] : undefined;
        var op = condition.operator || 'truthy';
        if (op === 'truthy') return Boolean(actual);
        var expected = condition.value;
        if (op === 'eq') {
          if (actual === undefined) return expected === undefined || expected === false || expected === '';
          return String(actual) === String(expected === undefined ? '' : expected) || actual === expected;
        }
        if (op === 'neq') {
          if (actual === undefined) return !(expected === undefined || expected === false || expected === '');
          return String(actual) !== String(expected === undefined ? '' : expected) && actual !== expected;
        }
        var actualNum = typeof actual === 'number' ? actual : Number(actual === undefined ? 0 : actual);
        var expectedNum = typeof expected === 'number' ? expected : Number(expected === undefined ? 0 : expected);
        if (!isFinite(actualNum) || !isFinite(expectedNum)) return false;
        if (op === 'gt') return actualNum > expectedNum;
        if (op === 'gte') return actualNum >= expectedNum;
        if (op === 'lt') return actualNum < expectedNum;
        if (op === 'lte') return actualNum <= expectedNum;
        return true;
      }

      function tbApplyEffects(variables, effects) {
        var next = tbSanitizeVars(variables);
        if (!Array.isArray(effects) || effects.length === 0) return next;
        for (var i = 0; i < effects.length; i++) {
          var eff = effects[i];
          if (!eff || !tbIsSafeVarKey(eff.variable)) continue;
          var key = eff.variable.trim();
          if (eff.op === 'clear') {
            delete next[key];
          } else if (eff.op === 'toggle') {
            next[key] = !next[key];
          } else if (eff.op === 'add') {
            var cur = typeof next[key] === 'number' ? next[key] : Number(next[key] === undefined ? 0 : next[key]);
            var delta = typeof eff.value === 'number' ? eff.value : Number(eff.value === undefined ? 1 : eff.value);
            next[key] = (isFinite(cur) ? cur : 0) + (isFinite(delta) ? delta : 0);
          } else if (eff.op === 'set') {
            if (typeof eff.value === 'string' || typeof eff.value === 'boolean' || (typeof eff.value === 'number' && isFinite(eff.value))) {
              next[key] = eff.value;
            } else {
              next[key] = true;
            }
          }
        }
        return next;
      }

      function tbLoadReadMap() {
        var raw = tbStorageGet(VN_READ_KEY);
        var map = {};
        if (!raw) return map;
        try {
          var arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            for (var i = 0; i < arr.length; i++) {
              if (typeof arr[i] === 'string' && arr[i]) map[arr[i]] = true;
            }
          }
        } catch (e) {}
        return map;
      }

      function tbMarkSceneRead(sceneId) {
        if (!sceneId || typeof sceneId !== 'string') return;
        state.readScenes[sceneId] = true;
        try {
          var ids = Object.keys(state.readScenes).slice(-500);
          tbStorageSet(VN_READ_KEY, JSON.stringify(ids));
        } catch (e) {}
      }

      function tbLoadPrefs() {
        var raw = tbStorageGet(VN_PREFS_KEY);
        var out = {
          textSpeedPreset: 'scene',
          hasAudioPrefs: false,
          volumePct: initVolume,
          muted: Boolean(initAudio.muted)
        };
        if (!raw) return out;
        try {
          var p = JSON.parse(raw);
          if (p && (p.textSpeedPreset === 'scene' || p.textSpeedPreset === 'slow' || p.textSpeedPreset === 'medium' || p.textSpeedPreset === 'fast' || p.textSpeedPreset === 'instant')) {
            out.textSpeedPreset = p.textSpeedPreset;
          }
          if (p && typeof p.volumePct === 'number' && isFinite(p.volumePct)) {
            out.volumePct = Math.max(0, Math.min(100, Math.round(p.volumePct)));
            out.hasAudioPrefs = true;
          }
          if (p && typeof p.muted === 'boolean') {
            out.muted = p.muted;
            out.hasAudioPrefs = true;
          }
        } catch (e) {}
        return out;
      }

      function tbSavePrefs() {
        tbStorageSet(VN_PREFS_KEY, JSON.stringify({
          textSpeedPreset: state.textSpeedPreset,
          volumePct: state.volumePct,
          muted: Boolean(state.muted)
        }));
      }

      function tbMirrorSavesToIdb(slotsMap) {
        try {
          if (typeof window === 'undefined' || !window.indexedDB) return;
          var req = window.indexedDB.open(VN_SAVE_DB_NAME, 1);
          req.onupgradeneeded = function () {
            try {
              var db = req.result;
              if (!db.objectStoreNames.contains(VN_SAVE_STORE)) {
                db.createObjectStore(VN_SAVE_STORE);
              }
            } catch (e) {}
          };
          req.onsuccess = function () {
            try {
              var db = req.result;
              var tx = db.transaction(VN_SAVE_STORE, 'readwrite');
              tx.objectStore(VN_SAVE_STORE).put(JSON.stringify(slotsMap), 'all');
              tx.oncomplete = function () { try { db.close(); } catch (e) {} };
              tx.onerror = function () { try { db.close(); } catch (e) {} };
            } catch (e) {}
          };
        } catch (e) {}
      }

      function tbSanitizeSaveSlotItem(slotNum, rawItem) {
        if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) return null;
        var rawIdx = typeof rawItem.sceneIndex === 'number' ? rawItem.sceneIndex : Number(rawItem.sceneIndex);
        if (!isFinite(rawIdx) || rawIdx < 0) return null;
        var maxIdx = Math.max(0, scenes.length - 1);
        var sceneIndex = Math.min(maxIdx, Math.max(0, Math.floor(rawIdx)));

        var rawHistory = Array.isArray(rawItem.history) ? rawItem.history.slice(-100) : [];
        var cleanHistory = [];
        for (var hi = 0; hi < rawHistory.length; hi++) {
          var h = rawHistory[hi];
          if (!h || typeof h !== 'object' || Array.isArray(h)) continue;
          var hIdx = typeof h.sceneIndex === 'number' ? h.sceneIndex : Number(h.sceneIndex);
          if (!isFinite(hIdx) || hIdx < 0) continue;
          var cleanHistEntry = {
            sceneIndex: Math.min(maxIdx, Math.max(0, Math.floor(hIdx))),
            audioAssetId: typeof h.audioAssetId === 'string' ? h.audioAssetId.slice(0, 160) : null,
            variables: tbSanitizeVars(h.variables),
          };
          if (typeof h.dialogueLogLength === 'number' && isFinite(h.dialogueLogLength) && h.dialogueLogLength >= 0) {
            cleanHistEntry.dialogueLogLength = Math.min(VN_MAX_LOG, Math.floor(h.dialogueLogLength));
          }
          cleanHistory.push(cleanHistEntry);
        }

        var rawLog = Array.isArray(rawItem.dialogueLog) ? rawItem.dialogueLog.slice(-VN_MAX_LOG) : [];
        var cleanLog = [];
        for (var li = 0; li < rawLog.length; li++) {
          var entry = rawLog[li];
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
          var cleanEntry = {
            sceneId: typeof entry.sceneId === 'string' ? entry.sceneId.slice(0, 160) : '',
            speaker: typeof entry.speaker === 'string' ? entry.speaker.slice(0, 120) : '',
            text: typeof entry.text === 'string' ? entry.text.slice(0, 4000) : '',
          };
          if (typeof entry.choiceTaken === 'string' && entry.choiceTaken) {
            cleanEntry.choiceTaken = entry.choiceTaken.slice(0, 300);
          }
          cleanLog.push(cleanEntry);
        }

        return {
          slot: slotNum,
          sceneIndex: sceneIndex,
          sceneId: typeof rawItem.sceneId === 'string' ? rawItem.sceneId.slice(0, 160) : '',
          speaker: typeof rawItem.speaker === 'string' ? rawItem.speaker.slice(0, 120) : '',
          excerpt: typeof rawItem.excerpt === 'string' ? rawItem.excerpt.slice(0, 500) : '',
          saveName: typeof rawItem.saveName === 'string' ? rawItem.saveName.slice(0, 120) : undefined,
          characterSummary: typeof rawItem.characterSummary === 'string' ? rawItem.characterSummary.slice(0, 240) : undefined,
          savedAt: typeof rawItem.savedAt === 'number' && isFinite(rawItem.savedAt) ? rawItem.savedAt : 0,
          history: cleanHistory,
          dialogueLog: cleanLog,
          variables: tbSanitizeVars(rawItem.variables),
        };
      }

      function tbParseSaveSlotsObject(parsed) {
        var out = {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
        for (var s = VN_AUTO_SAVE_SLOT; s <= VN_SAVE_SLOTS; s++) {
          var key = String(s);
          if (!tbHasOwn(parsed, key)) continue;
          var cleanItem = tbSanitizeSaveSlotItem(s, parsed[key]);
          if (cleanItem) {
            out[s] = cleanItem;
          }
        }
        return out;
      }

      function tbLoadSaveSlots() {
        var raw = tbStorageGet(VN_SAVE_KEY);
        if (!raw) return {};
        try {
          return tbParseSaveSlotsObject(JSON.parse(raw));
        } catch (e) {
          return {};
        }
      }

      function tbRecoverSavesFromIdb() {
        try {
          if (Object.keys(tbLoadSaveSlots()).length > 0) return;
          if (typeof window === 'undefined' || !window.indexedDB) return;
          var req = window.indexedDB.open(VN_SAVE_DB_NAME, 1);
          req.onupgradeneeded = function () {
            try {
              var db = req.result;
              if (!db.objectStoreNames.contains(VN_SAVE_STORE)) {
                db.createObjectStore(VN_SAVE_STORE);
              }
            } catch (e) {}
          };
          req.onsuccess = function () {
            try {
              var db = req.result;
              if (!db.objectStoreNames.contains(VN_SAVE_STORE)) {
                try { db.close(); } catch (e) {}
                return;
              }
              var tx = db.transaction(VN_SAVE_STORE, 'readonly');
              var store = tx.objectStore(VN_SAVE_STORE);
              function applyRecoveredRaw(rawVal) {
                if (typeof rawVal !== 'string' || !rawVal) return false;
                try {
                  if (Object.keys(tbLoadSaveSlots()).length > 0) return false;
                  var recovered = tbParseSaveSlotsObject(JSON.parse(rawVal));
                  if (Object.keys(recovered).length === 0) return false;
                  tbStorageSet(VN_SAVE_KEY, JSON.stringify(recovered));
                  if (state.screen === 'menu' || state.activeModal === 'load' || state.activeModal === 'save') {
                    render();
                  }
                  return true;
                } catch (e) {
                  return false;
                }
              }
              var getReq = store.get('all');
              getReq.onsuccess = function () {
                if (applyRecoveredRaw(getReq.result)) {
                  try { db.close(); } catch (e) {}
                  return;
                }
                try {
                  var snapReq = store.get('snapshot');
                  snapReq.onsuccess = function () {
                    applyRecoveredRaw(snapReq.result);
                    try { db.close(); } catch (e) {}
                  };
                  snapReq.onerror = function () { try { db.close(); } catch (e) {} };
                } catch (e) {
                  try { db.close(); } catch (e2) {}
                }
              };
              getReq.onerror = function () { try { db.close(); } catch (e) {} };
            } catch (e) {}
          };
        } catch (e) {}
      }

      function tbPersistSaveSlots(slotsMap, deletedSlot) {
        var current = tbLoadSaveSlots();
        if (deletedSlot !== undefined && deletedSlot !== null) {
          delete current[String(deletedSlot)];
        }
        if (slotsMap && typeof slotsMap === 'object') {
          var keys = Object.keys(slotsMap);
          for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            if (!tbHasOwn(slotsMap, k)) continue;
            if (deletedSlot !== undefined && deletedSlot !== null && String(deletedSlot) === k) continue;
            var incoming = slotsMap[k];
            if (!incoming || typeof incoming !== 'object') continue;
            var existing = current[k];
            if (!existing || (Number(incoming.savedAt) || 0) >= (Number(existing.savedAt) || 0)) {
              current[k] = incoming;
            }
          }
        }
        tbStorageSet(VN_SAVE_KEY, JSON.stringify(current));
        tbMirrorSavesToIdb(current);
      }

      function tbGetLatestSaveSlot() {
        var slots = tbLoadSaveSlots();
        var best = null;
        var keys = Object.keys(slots);
        for (var i = 0; i < keys.length; i++) {
          var item = slots[keys[i]];
          if (!item) continue;
          if (!best || (Number(item.savedAt) || 0) > (Number(best.savedAt) || 0)) {
            best = item;
          }
        }
        return best;
      }

      function tbHasAnySaves() {
        return tbGetLatestSaveSlot() !== null;
      }

      function tbClampMenuZ(val, fallback) {
        var num = typeof val === 'number' ? val : Number(val);
        if (isNaN(num) || !isFinite(num)) return fallback;
        return Math.max(-100, Math.min(100, Math.round(num)));
      }

      function tbClampMenuDim(val, min, max, fallback) {
        var num = typeof val === 'number' ? val : Number(val);
        if (isNaN(num) || !isFinite(num)) return fallback;
        return Math.max(min, Math.min(max, Math.round(num * 100) / 100));
      }

      function tbComputeMenuElementCss(el, stageW, stageH) {
        var safeW = Math.max(100, stageW);
        var safeH = Math.max(100, stageH);
        var wPct = tbClampMenuDim(el.widthPct, 4, 100, 26);
        var hPct = tbClampMenuDim(el.heightPct, 3, 100, 7.5);
        var rawW = (safeW * wPct) / 100;
        var rawH = (safeH * hPct) / 100;
        var minW = Math.min(safeW * 0.92, wPct >= 20 ? 120 : 72);
        var width = Math.min(safeW, Math.max(minW, rawW));
        var height = Math.min(safeH, Math.max(28, rawH));

        var ox = el.unit === 'px' ? (Number(el.x) || 0) : (safeW * (Number(el.x) || 0)) / 100;
        var oy = el.unit === 'px' ? (Number(el.y) || 0) : (safeH * (Number(el.y) || 0)) / 100;
        var anchor = typeof el.anchor === 'string' ? el.anchor : 'center';
        var left = 0;
        var top = 0;

        if (el.unit === 'center') {
          left = (safeW - width) / 2 + ox;
          top = (safeH - height) / 2 + oy;
        } else {
          if (anchor.slice(-4) === 'left') left = ox;
          else if (anchor.slice(-5) === 'right') left = safeW - width - ox;
          else left = (safeW - width) / 2 + ox;

          if (anchor.slice(0, 3) === 'top') top = oy;
          else if (anchor.slice(0, 6) === 'bottom') top = safeH - height - oy;
          else top = (safeH - height) / 2 + oy;
        }

        var clampedLeft = Math.max(-width * 0.25, Math.min(safeW - width * 0.75, left));
        var clampedTop = Math.max(-height * 0.25, Math.min(safeH - height * 0.75, top));
        return {
          position: 'absolute',
          left: ((clampedLeft / Math.max(1, safeW)) * 100) + '%',
          top: ((clampedTop / Math.max(1, safeH)) * 100) + '%',
          width: ((width / Math.max(1, safeW)) * 100) + '%',
          height: ((height / Math.max(1, safeH)) * 100) + '%',
          zIndex: String(tbClampMenuZ(el.z, 10))
        };
      }

      var savedPrefs = tbLoadPrefs();

      var state = {
        screen: 'engine-intro',
        sceneIndex: 0,
        history: [],
        variables: {},
        dialogueLog: [],
        lastCompletedAt: 0,
        currentDialogueCompleted: false,
        forceCompleteAfterLoad: false,
        draftSaveName: '',
        pendingOverwriteSlot: null,
        pendingImportData: null,
        importError: '',
        textSpeedPreset: savedPrefs.textSpeedPreset,
        autoPlay: false,
        skipRead: false,
        activeModal: null,
        readScenes: tbLoadReadMap(),
        toastMessage: '',
        activeAudioId: mainMenu.musicAssetId || null,
        muted: savedPrefs.hasAudioPrefs ? savedPrefs.muted : Boolean(initAudio.muted),
        volumePct: savedPrefs.hasAudioPrefs ? savedPrefs.volumePct : initVolume,
        activeLang: primaryLang,
        audioUnlocked: false,
        currentTrackId: null,
        rafId: 0,
        twTimerId: 0,
        autoTimerId: 0,
        skipTimerId: 0,
        toastTimerId: 0,
        introFadeTimerId: 0,
        introDoneTimerId: 0
      };

      function syncDocumentDirection(code) {
        var dir = typeof tbGetLangDir === 'function' ? tbGetLangDir(code) : 'ltr';
        if (typeof document !== 'undefined' && document.documentElement) {
          document.documentElement.dir = dir;
          document.documentElement.lang = code || primaryLang;
        }
        if (stage) {
          stage.setAttribute('dir', dir);
        }
      }

      function getLabels() {
        if (DATA.labelsByLang && tbHasOwn(DATA.labelsByLang, state.activeLang) && DATA.labelsByLang[state.activeLang]) {
          return DATA.labelsByLang[state.activeLang];
        }
        return labels;
      }

      function isFactoryMenuLabel(field, val) {
        var trimmed = typeof val === 'string' ? val.trim() : '';
        if (!trimmed) return true;
        var list = DATA.factoryAliases && tbHasOwn(DATA.factoryAliases, field) ? DATA.factoryAliases[field] : null;
        if (!list) return false;
        for (var i = 0; i < list.length; i++) {
          if (list[i] === trimmed) return true;
        }
        return false;
      }

      function resolveMenuTexts() {
        var active = state.activeLang || primaryLang;
        var L = getLabels();
        var activeTr = (active !== primaryLang && mainMenu.translations && tbHasOwn(mainMenu.translations, active))
          ? mainMenu.translations[active]
          : null;
        var defaultsForActive = {
          startButtonText: L.defaultStartBtn,
          settingsButtonText: L.defaultSettingsBtn,
          creditsButtonText: L.defaultCreditsBtn,
          creditsTitle: L.creditsTitleFallback,
          creditsAuthorLabel: L.creditsAuthorLabel,
          creditsMediaLabel: L.creditsMediaLabel,
          creditsThanksLabel: L.creditsThanksLabel
        };
        function pickLabel(field) {
          if (activeTr && typeof activeTr[field] === 'string' && activeTr[field].trim().length > 0) {
            return activeTr[field];
          }
          var primaryVal = mainMenu[field];
          if (active !== primaryLang) {
            if (typeof primaryVal === 'string' && primaryVal.trim().length > 0 && !isFactoryMenuLabel(field, primaryVal)) {
              return primaryVal;
            }
            return defaultsForActive[field] || '';
          }
          if (typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
            return primaryVal;
          }
          return defaultsForActive[field] || '';
        }
        function pickContent(field, extraFallback) {
          if (activeTr && typeof activeTr[field] === 'string' && activeTr[field].trim().length > 0) {
            return activeTr[field];
          }
          var primaryVal = mainMenu[field];
          if (typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
            return primaryVal;
          }
          return extraFallback || '';
        }
        function pickOptionalMenuBtn(field) {
          if (activeTr && typeof activeTr[field] === 'string' && activeTr[field].trim().length > 0) {
            return activeTr[field].trim();
          }
          var primaryVal = mainMenu[field];
          if (active === primaryLang && typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
            return primaryVal.trim();
          }
          return '';
        }
        return {
          gameTitle: pickContent('gameTitle', ''),
          gameSubtitle: pickContent('gameSubtitle', ''),
          startButtonText: pickLabel('startButtonText'),
          continueButtonText: pickOptionalMenuBtn('continueButtonText'),
          newGameButtonText: pickOptionalMenuBtn('newGameButtonText'),
          loadButtonText: pickOptionalMenuBtn('loadButtonText'),
          saveButtonText: pickOptionalMenuBtn('saveButtonText'),
          galleryButtonText: pickOptionalMenuBtn('galleryButtonText'),
          exitButtonText: pickOptionalMenuBtn('exitButtonText'),
          settingsButtonText: pickLabel('settingsButtonText'),
          creditsButtonText: pickLabel('creditsButtonText'),
          creditsTitle: pickLabel('creditsTitle'),
          creditsAuthorLabel: pickLabel('creditsAuthorLabel'),
          creditsAuthorText: pickContent('creditsAuthorText', ''),
          creditsMediaLabel: pickLabel('creditsMediaLabel'),
          creditsMediaText: pickContent('creditsMediaText', ''),
          creditsThanksLabel: pickLabel('creditsThanksLabel'),
          creditsThanksText: pickContent('creditsThanksText', ''),
          creditsExtraText: pickContent('creditsExtraText', '')
        };
      }

      function resolveSceneText(sc) {
        if (!sc) return { speakerName: '', dialogueText: '' };
        var active = state.activeLang || primaryLang;
        if (active === primaryLang) {
          return {
            speakerName: sc.speakerName || '',
            dialogueText: sc.dialogueText || ''
          };
        }
        var trMap = sc.translations || {};
        var entry = tbHasOwn(trMap, active) ? trMap[active] : null;
        if (entry && typeof entry.dialogueText === 'string' && entry.dialogueText.trim().length > 0) {
          var trSp = typeof entry.speakerName === 'string' && entry.speakerName.trim().length > 0
            ? entry.speakerName
            : (sc.speakerName || '');
          return {
            speakerName: trSp,
            dialogueText: entry.dialogueText
          };
        }
        return {
          speakerName: sc.speakerName || '',
          dialogueText: sc.dialogueText || ''
        };
      }

      function resolveChoiceLabel(choice) {
        if (!choice) return '';
        var active = state.activeLang || primaryLang;
        if (active !== primaryLang && choice.translations && tbHasOwn(choice.translations, active)) {
          var trVal = choice.translations[active];
          if (typeof trVal === 'string' && trVal.trim().length > 0) {
            return trVal;
          }
        }
        return choice.label || '';
      }

      function tbFilterPlayableChoices(scene) {
        var raw = scene && Array.isArray(scene.choices) ? scene.choices : [];
        var playable = [];
        for (var i = 0; i < raw.length; i++) {
          var ch = raw[i];
          if (!ch || typeof ch !== 'object') continue;
          var lbl = resolveChoiceLabel(ch).trim();
          if (lbl.length === 0) continue;
          if (!tbEvalCondition(state.variables, ch.condition)) continue;
          playable.push(ch);
        }
        return playable;
      }

      function tbResolveTextSpeedMs(sceneSpeedMs) {
        if (state.textSpeedPreset === 'instant') return 0;
        if (state.textSpeedPreset === 'fast') return 16;
        if (state.textSpeedPreset === 'medium') return 34;
        if (state.textSpeedPreset === 'slow') return 52;
        return Math.max(0, Math.round(sceneSpeedMs));
      }

      function tbAdvanceGuard(isDialogueVisible, isTyping, hasChoices, detail) {
        if (!isDialogueVisible) return 'ignore';
        if (typeof detail === 'number' && detail > 1) return 'ignore';
        if (isTyping) return 'complete';
        if (hasChoices) return 'ignore';
        if (state.lastCompletedAt > 0 && (Date.now() - state.lastCompletedAt) < VN_POST_COMPLETE_GUARD_MS) {
          return 'ignore';
        }
        return 'advance';
      }

      function tbAppendDialogueLog(scene, speakerName, dialogueText, choiceTaken) {
        if (!scene) return;
        var cleanText = String(dialogueText || '').trim();
        if (!cleanText && !choiceTaken) return;
        var entry = {
          id: scene.id + '_' + state.dialogueLog.length,
          sceneId: scene.id || '',
          speaker: String(speakerName || '').trim(),
          text: cleanText,
          choiceTaken: choiceTaken ? String(choiceTaken).trim() : undefined
        };
        var last = state.dialogueLog[state.dialogueLog.length - 1];
        if (last && last.sceneId === entry.sceneId && last.speaker === entry.speaker && last.text === entry.text && last.choiceTaken === entry.choiceTaken) {
          return;
        }
        state.dialogueLog.push(entry);
        if (state.dialogueLog.length > VN_MAX_LOG) {
          state.dialogueLog = state.dialogueLog.slice(state.dialogueLog.length - VN_MAX_LOG);
        }
      }

      function tbShowToast(msg) {
        state.toastMessage = msg || '';
        if (state.toastTimerId) {
          clearTimeout(state.toastTimerId);
          state.toastTimerId = 0;
        }
        if (typeof syncToastOverlay === 'function') {
          syncToastOverlay();
        } else {
          render();
        }
        if (state.toastMessage) {
          state.toastTimerId = window.setTimeout(function () {
            state.toastMessage = '';
            state.toastTimerId = 0;
            if (typeof syncToastOverlay === 'function') {
              syncToastOverlay();
            } else {
              render();
            }
          }, 2200);
        }
      }

      function tbBuildCharSummary(sceneObj) {
        if (!sceneObj || !Array.isArray(sceneObj.characters) || sceneObj.characters.length === 0) return '';
        var names = [];
        for (var i = 0; i < sceneObj.characters.length; i++) {
          var ch = sceneObj.characters[i];
          if (ch && typeof ch.name === 'string' && ch.name.trim()) names.push(ch.name.trim());
        }
        return names.slice(0, 4).join(', ').slice(0, 120);
      }

      function tbCreateSlotSnapshot(slotNum, saveName, isAuto) {
        var cur = scenes[state.sceneIndex];
        if (!cur) return null;
        var resolved = resolveSceneText(cur);
        var cleanName = typeof saveName === 'string' ? saveName.trim().slice(0, 80) : '';
        return {
          slot: slotNum,
          autoSave: Boolean(isAuto || slotNum === VN_AUTO_SAVE_SLOT),
          saveName: cleanName || undefined,
          sceneId: cur.id,
          sceneIndex: state.sceneIndex,
          activeAudioId: state.activeAudioId,
          dialogueCompleted: Boolean(state.currentDialogueCompleted),
          characterSummary: tbBuildCharSummary(cur) || undefined,
          history: state.history.slice(-100),
          dialogueLog: state.dialogueLog.slice(-VN_MAX_LOG),
          variables: tbSanitizeVars(state.variables),
          speaker: String(resolved.speakerName || '').trim().slice(0, 64),
          excerpt: String(resolved.dialogueText || '').trim().slice(0, 120),
          savedAt: Date.now()
        };
      }

      function tbAutoSave() {
        if (mainMenu && mainMenu.autoSaveEnabled === false) return;
        var snap = tbCreateSlotSnapshot(VN_AUTO_SAVE_SLOT, '', true);
        if (!snap) return;
        var patch = {};
        patch[String(VN_AUTO_SAVE_SLOT)] = snap;
        tbPersistSaveSlots(patch);
      }

      function tbSaveToSlot(slotNum, saveName) {
        var safeSlot = Math.max(1, Math.min(VN_SAVE_SLOTS, Number(slotNum) || 1));
        var snap = tbCreateSlotSnapshot(safeSlot, saveName, false);
        if (!snap) return;
        var L = getLabels();
        var patch = {};
        patch[String(safeSlot)] = snap;
        tbPersistSaveSlots(patch);
        state.pendingOverwriteSlot = null;
        state.pendingImportData = null;
        state.draftSaveName = '';
        state.importError = '';
        state.activeModal = null;
        if (typeof renderModalOnly === 'function') { renderModalOnly(); } else { render(); }
        tbShowToast(String(L.saveSuccess || 'Saved').replace('{slot}', String(safeSlot)));
      }

      function tbLoadFromSlot(slotNum, customToast) {
        var slots = tbLoadSaveSlots();
        var data = slots[String(slotNum)];
        if (!data) return;
        var L = getLabels();
        var idx = typeof data.sceneIndex === 'number' ? data.sceneIndex : 0;
        if (data.sceneId) {
          for (var i = 0; i < scenes.length; i++) {
            if (scenes[i] && scenes[i].id === data.sceneId) {
              idx = i;
              break;
            }
          }
        }
        if (idx < 0 || idx >= scenes.length) idx = 0;
        state.sceneIndex = idx;
        state.history = Array.isArray(data.history) ? data.history : [];
        state.dialogueLog = Array.isArray(data.dialogueLog) ? data.dialogueLog : [];
        state.variables = tbSanitizeVars(data.variables);
        state.activeAudioId = data.activeAudioId !== undefined ? data.activeAudioId : resolveNextSceneAudio(mainMenu.musicAssetId || null, scenes[idx]);
        state.forceCompleteAfterLoad = Boolean(data.dialogueCompleted);
        state.currentDialogueCompleted = Boolean(data.dialogueCompleted);
        state.lastCompletedAt = 0;
        state.pendingOverwriteSlot = null;
        state.pendingImportData = null;
        state.importError = '';
        state.autoPlay = false;
        state.skipRead = false;
        state.activeModal = null;
        state.screen = scenes.length > 0 ? 'playing' : 'ended';
        render();
        var label = slotNum === VN_AUTO_SAVE_SLOT ? (L.autoSaveLabel || 'Auto') : String(slotNum);
        tbShowToast(customToast || String(L.loadSuccess || 'Loaded').replace('{slot}', label));
      }

      function tbContinueGame() {
        unlockTwAudio();
        var latest = tbGetLatestSaveSlot();
        if (!latest) return;
        tbLoadFromSlot(latest.slot);
      }

      function tbDeleteSaveSlot(slotNum) {
        if (state.pendingOverwriteSlot === slotNum) {
          state.pendingOverwriteSlot = null;
        }
        tbPersistSaveSlots(null, slotNum);
        if (typeof renderModalOnly === 'function') {
          renderModalOnly();
        } else {
          render();
        }
      }

      function tbSlugifyTitle(title) {
        var clean = String(title || 'talebound')
          .replace(/ğ/gi, 'g')
          .replace(/ü/gi, 'u')
          .replace(/ş/gi, 's')
          .replace(/ı/g, 'i')
          .replace(/İ/g, 'i')
          .replace(/ö/gi, 'o')
          .replace(/ç/gi, 'c')
          .replace(/ə/gi, 'e')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        return clean || 'talebound';
      }

      function tbBuildSaveFileName(title, slotNum) {
        var slug = tbSlugifyTitle(title);
        if (slotNum === VN_AUTO_SAVE_SLOT) return slug + '-save-auto.json';
        var padded = ('000' + String(Math.max(1, Number(slotNum) || 1))).slice(-3);
        return slug + '-save-' + padded + '.json';
      }

      function tbBuildSaveFileEnvelope(slotData) {
        var ts = Number(slotData.savedAt) || Date.now();
        return {
          format: VN_SAVE_FORMAT,
          formatVersion: VN_SAVE_FORMAT_VERSION,
          gameId: gameId,
          gameName: String((mainMenu && mainMenu.gameTitle) || 'TaleBound').slice(0, 120),
          gameVersion: gameVersion,
          savedAt: ts,
          save: {
            slot: slotData.slot,
            autoSave: Boolean(slotData.autoSave || slotData.slot === VN_AUTO_SAVE_SLOT),
            saveName: slotData.saveName,
            gameId: gameId,
            gameName: String((mainMenu && mainMenu.gameTitle) || 'TaleBound').slice(0, 120),
            gameVersion: gameVersion,
            formatVersion: VN_SAVE_FORMAT_VERSION,
            sceneId: slotData.sceneId,
            sceneIndex: slotData.sceneIndex,
            activeAudioId: slotData.activeAudioId === undefined ? null : slotData.activeAudioId,
            dialogueCompleted: Boolean(slotData.dialogueCompleted),
            characterSummary: slotData.characterSummary,
            history: Array.isArray(slotData.history) ? slotData.history.slice(-100) : [],
            dialogueLog: Array.isArray(slotData.dialogueLog) ? slotData.dialogueLog.slice(-VN_MAX_LOG) : [],
            variables: tbSanitizeVars(slotData.variables),
            speaker: String(slotData.speaker || '').slice(0, 64),
            excerpt: String(slotData.excerpt || '').slice(0, 120),
            savedAt: ts
          }
        };
      }

      function tbExportSaveSlot(slotNum) {
        var slots = tbLoadSaveSlots();
        var data = slots[String(slotNum)];
        if (!data) return;
        try {
          var env = tbBuildSaveFileEnvelope(data);
          var json = JSON.stringify(env, null, 2);
          var blob = new Blob([json], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = tbBuildSaveFileName((mainMenu && mainMenu.gameTitle) || 'talebound', slotNum);
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        } catch (e) {}
      }

      function tbHasForbiddenKeys(val, depth) {
        if (depth > 8 || !val || typeof val !== 'object') return false;
        if (Array.isArray(val)) {
          for (var i = 0; i < val.length; i++) {
            if (tbHasForbiddenKeys(val[i], depth + 1)) return true;
          }
          return false;
        }
        var keys = Object.keys(val);
        for (var j = 0; j < keys.length; j++) {
          var k = keys[j];
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') return true;
          if (tbHasForbiddenKeys(val[k], depth + 1)) return true;
        }
        return false;
      }

      function tbValidateAndParseSaveFile(rawJson) {
        if (typeof rawJson !== 'string' || !rawJson.trim()) {
          return { ok: false, errorCode: 'invalid' };
        }
        if (rawJson.length > VN_MAX_SAVE_FILE_BYTES) {
          return { ok: false, errorCode: 'too-large' };
        }
        var parsed;
        try {
          parsed = JSON.parse(rawJson);
        } catch (e) {
          return { ok: false, errorCode: 'invalid' };
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || tbHasForbiddenKeys(parsed, 0)) {
          return { ok: false, errorCode: 'invalid' };
        }
        if (parsed.format !== VN_SAVE_FORMAT) {
          return { ok: false, errorCode: 'invalid' };
        }
        if (parsed.formatVersion !== VN_SAVE_FORMAT_VERSION) {
          return { ok: false, errorCode: 'version' };
        }
        if (typeof parsed.gameId !== 'string' || parsed.gameId !== gameId) {
          return { ok: false, errorCode: 'wrong-game' };
        }
        var st = parsed.save;
        if (!st || typeof st !== 'object' || Array.isArray(st)) {
          return { ok: false, errorCode: 'invalid' };
        }
        if (typeof st.sceneIndex !== 'number' || !isFinite(st.sceneIndex) || st.sceneIndex < 0) {
          return { ok: false, errorCode: 'invalid' };
        }
        var foundIdx = -1;
        if (typeof st.sceneId === 'string' && st.sceneId) {
          for (var i = 0; i < scenes.length; i++) {
            if (scenes[i] && scenes[i].id === st.sceneId) {
              foundIdx = i;
              break;
            }
          }
        }
        if (foundIdx === -1) {
          return { ok: false, errorCode: 'scene' };
        }
        if (st.variables !== undefined && (typeof st.variables !== 'object' || st.variables === null || Array.isArray(st.variables))) {
          return { ok: false, errorCode: 'invalid' };
        }
        return {
          ok: true,
          data: {
            slot: Math.max(VN_AUTO_SAVE_SLOT, Math.min(VN_SAVE_SLOTS, Number(st.slot) || 1)),
            autoSave: Boolean(st.autoSave),
            saveName: typeof st.saveName === 'string' ? st.saveName.slice(0, 80) : undefined,
            sceneId: st.sceneId,
            sceneIndex: foundIdx,
            activeAudioId: typeof st.activeAudioId === 'string' || st.activeAudioId === null ? st.activeAudioId : null,
            dialogueCompleted: Boolean(st.dialogueCompleted),
            characterSummary: typeof st.characterSummary === 'string' ? st.characterSummary.slice(0, 120) : undefined,
            history: Array.isArray(st.history) ? st.history.slice(-100) : [],
            dialogueLog: Array.isArray(st.dialogueLog) ? st.dialogueLog.slice(-VN_MAX_LOG) : [],
            variables: tbSanitizeVars(st.variables),
            speaker: typeof st.speaker === 'string' ? st.speaker.slice(0, 64) : '',
            excerpt: typeof st.excerpt === 'string' ? st.excerpt.slice(0, 120) : '',
            savedAt: typeof st.savedAt === 'number' && isFinite(st.savedAt) ? st.savedAt : Date.now()
          }
        };
      }

      function tbFindAvailableImportSlot(slots, preferredSlot) {
        if (typeof preferredSlot === 'number' && preferredSlot >= 1 && preferredSlot <= VN_SAVE_SLOTS && !slots[String(preferredSlot)]) {
          return preferredSlot;
        }
        for (var s = 1; s <= VN_SAVE_SLOTS; s++) {
          if (!slots[String(s)]) return s;
        }
        return null;
      }

      function tbConfirmImportOverwrite(slotNum) {
        var data = state.pendingImportData;
        if (!data) return;
        var L = getLabels();
        var safeSlot = Math.max(1, Math.min(VN_SAVE_SLOTS, Number(slotNum) || 1));
        data.slot = safeSlot;
        data.autoSave = false;
        var patch = {};
        patch[String(safeSlot)] = data;
        tbPersistSaveSlots(patch);
        state.pendingImportData = null;
        state.pendingOverwriteSlot = null;
        state.importError = '';
        tbLoadFromSlot(safeSlot, String(L.importSuccess || 'Imported').replace('{slot}', String(safeSlot)));
      }

      function tbImportSaveText(rawText) {
        var L = getLabels();
        var resCheck = tbValidateAndParseSaveFile(rawText);
        if (!resCheck.ok) {
          var errMap = {
            'too-large': L.importErrorTooLarge || L.importErrorInvalid,
            'wrong-game': L.importErrorWrongGame || L.importErrorInvalid,
            'version': L.importErrorVersion || L.importErrorInvalid,
            'scene': L.importErrorScene || L.importErrorInvalid,
            'invalid': L.importErrorInvalid || 'Invalid save file.'
          };
          state.importError = errMap[resCheck.errorCode] || errMap.invalid;
          if (typeof renderModalOnly === 'function') { renderModalOnly(); } else { render(); }
          return;
        }
        var slots = tbLoadSaveSlots();
        var freeSlot = tbFindAvailableImportSlot(slots, resCheck.data.slot);
        if (freeSlot === null) {
          state.importError = '';
          state.pendingImportData = resCheck.data;
          state.pendingOverwriteSlot = (resCheck.data.slot >= 1 && resCheck.data.slot <= VN_SAVE_SLOTS) ? resCheck.data.slot : 1;
          if (typeof renderModalOnly === 'function') { renderModalOnly(); } else { render(); }
          return;
        }
        resCheck.data.slot = freeSlot;
        resCheck.data.autoSave = false;
        var importPatch = {};
        importPatch[String(freeSlot)] = resCheck.data;
        tbPersistSaveSlots(importPatch);
        state.importError = '';
        state.pendingImportData = null;
        state.pendingOverwriteSlot = null;
        tbLoadFromSlot(freeSlot, String(L.importSuccess || 'Imported').replace('{slot}', String(freeSlot)));
      }

      function resolveNextIndex(targetId, isChoice) {
        if (scenes.length === 0 || state.sceneIndex < 0 || state.sceneIndex >= scenes.length) {
          return 'ended';
        }
        if (isChoice) {
          if (!targetId || targetId === '__end__') return 'ended';
          for (var ci = 0; ci < scenes.length; ci++) {
            if (scenes[ci] && scenes[ci].id === targetId) return ci;
          }
          return 'ended';
        }
        if (typeof targetId === 'string' && targetId.trim().length > 0) {
          if (targetId === '__end__') return 'ended';
          for (var i = 0; i < scenes.length; i++) {
            if (scenes[i] && scenes[i].id === targetId) return i;
          }
          return 'ended';
        }
        var cur = scenes[state.sceneIndex];
        if (!cur) return 'ended';
        if (cur.nextSceneId === '__end__') return 'ended';
        if (cur.nextSceneId) {
          for (var j = 0; j < scenes.length; j++) {
            if (scenes[j] && scenes[j].id === cur.nextSceneId) return j;
          }
          return 'ended';
        }
        if (cur.parentId) return 'ended';
        for (var k = state.sceneIndex + 1; k < scenes.length; k++) {
          if (scenes[k] && !scenes[k].parentId) return k;
        }
        return 'ended';
      }

      var twAudioCtx = null;
      var twNoiseBuffer = null;
      var twLastSoundAtMs = 0;
      var TW_MIN_SOUND_INTERVAL_MS = 20;

      function getTwNowMs() {
        return (typeof performance !== 'undefined' && typeof performance.now === 'function')
          ? performance.now()
          : Date.now();
      }

      function getTwAudioCtx() {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!twAudioCtx) {
          twAudioCtx = new Ctx();
          twLastSoundAtMs = 0;
        }
        return twAudioCtx;
      }

      function getTwNoiseBuffer(ctx) {
        if (twNoiseBuffer && twNoiseBuffer.sampleRate === ctx.sampleRate) return twNoiseBuffer;
        var len = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        twNoiseBuffer = buf;
        return buf;
      }

      function unlockTwAudio() {
        var ctx = getTwAudioCtx();
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(function (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] Typewriter audio unlock skipped:", err); });
        }
      }

      function suspendTwAudio() {
        twLastSoundAtMs = 0;
        if (twAudioCtx && twAudioCtx.state === 'running' && typeof twAudioCtx.suspend === 'function') {
          twAudioCtx.suspend().catch(function () {});
        }
      }

      function playTwSound(soundId) {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        var vol = Math.max(0, Math.min(1, state.volumePct / 100));
        if (state.muted || vol <= 0 || !soundId || soundId === 'none') return;
        var nowMs = getTwNowMs();
        if (twLastSoundAtMs > 0 && (nowMs - twLastSoundAtMs) < TW_MIN_SOUND_INTERVAL_MS) return;
        var ctx = getTwAudioCtx();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] Typewriter audio resume skipped:", err); });
        }
        if (ctx.state !== 'running') return;
        twLastSoundAtMs = nowMs;

        var now = ctx.currentTime;
        var pJitter = 0.92 + Math.random() * 0.16;
        var gJitter = (0.85 + Math.random() * 0.25) * vol;

        if (soundId === 'classic-typewriter') {
          var n1 = ctx.createBufferSource();
          n1.buffer = getTwNoiseBuffer(ctx);
          var f1 = ctx.createBiquadFilter();
          f1.type = 'bandpass';
          f1.frequency.setValueAtTime(1900 * pJitter, now);
          f1.Q.setValueAtTime(1.8, now);
          var ng1 = ctx.createGain();
          ng1.gain.setValueAtTime(Math.max(0.001, 0.16 * gJitter), now);
          ng1.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
          n1.connect(f1); f1.connect(ng1); ng1.connect(ctx.destination);
          n1.start(now); n1.stop(now + 0.025);

          var o1 = ctx.createOscillator();
          o1.type = 'triangle';
          o1.frequency.setValueAtTime(215 * pJitter, now);
          o1.frequency.exponentialRampToValueAtTime(72, now + 0.028);
          var og1 = ctx.createGain();
          og1.gain.setValueAtTime(Math.max(0.001, 0.17 * gJitter), now);
          og1.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
          o1.connect(og1); og1.connect(ctx.destination);
          o1.start(now); o1.stop(now + 0.035);
        } else if (soundId === 'soft-keyboard') {
          var n2 = ctx.createBufferSource();
          n2.buffer = getTwNoiseBuffer(ctx);
          var f2 = ctx.createBiquadFilter();
          f2.type = 'bandpass';
          f2.frequency.setValueAtTime(1050 * pJitter, now);
          f2.Q.setValueAtTime(1.3, now);
          var ng2 = ctx.createGain();
          ng2.gain.setValueAtTime(Math.max(0.001, 0.08 * gJitter), now);
          ng2.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
          n2.connect(f2); f2.connect(ng2); ng2.connect(ctx.destination);
          n2.start(now); n2.stop(now + 0.018);

          var o2 = ctx.createOscillator();
          o2.type = 'sine';
          o2.frequency.setValueAtTime(320 * pJitter, now);
          o2.frequency.exponentialRampToValueAtTime(155, now + 0.018);
          var og2 = ctx.createGain();
          og2.gain.setValueAtTime(Math.max(0.001, 0.085 * gJitter), now);
          og2.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
          o2.connect(og2); og2.connect(ctx.destination);
          o2.start(now); o2.stop(now + 0.022);
        } else if (soundId === 'retro-8bit') {
          var o3 = ctx.createOscillator();
          o3.type = 'square';
          var bf = 560 * pJitter;
          o3.frequency.setValueAtTime(bf, now);
          o3.frequency.setValueAtTime(bf * 1.12, now + 0.009);
          var f3 = ctx.createBiquadFilter();
          f3.type = 'lowpass';
          f3.frequency.setValueAtTime(2400, now);
          var og3 = ctx.createGain();
          og3.gain.setValueAtTime(Math.max(0.001, 0.055 * gJitter), now);
          og3.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
          o3.connect(f3); f3.connect(og3); og3.connect(ctx.destination);
          o3.start(now); o3.stop(now + 0.03);
        }
      }

      function getTwDelay(text, idx, baseMs) {
        var ch = text.charAt(idx);
        var next = text.charAt(idx + 1);
        if (ch === '.' && next === '.') return Math.max(14, Math.round(baseMs * 0.75));
        if (ch === '.' || ch === '!' || ch === '?' || ch === '…') return baseMs + Math.max(150, Math.round(baseMs * 5.2));
        if (ch === ',' || ch === ';' || ch === ':') return baseMs + Math.max(70, Math.round(baseMs * 2.5));
        if (ch === '\\n') return baseMs + Math.max(110, Math.round(baseMs * 3.4));
        if (ch === ' ' || ch === '\\t') return Math.max(8, Math.round(baseMs * 0.65));
        return Math.max(8, Math.round(baseMs * (0.88 + Math.random() * 0.24)));
      }

      function resolveSceneTw(scene) {
        if (scene && scene.typewriterMode === 'custom') {
          return {
            sound: scene.typewriterSound || theme.typewriterSound || 'soft-keyboard',
            speedMs: typeof scene.typewriterSpeedMs === 'number' ? scene.typewriterSpeedMs : (theme.typewriterSpeedMs || 34)
          };
        }
        return {
          sound: theme.typewriterSound || 'soft-keyboard',
          speedMs: typeof theme.typewriterSpeedMs === 'number' ? theme.typewriterSpeedMs : 34
        };
      }

      function hexToRgba(hex, opacity) {
        var clean = String(hex || '#121622').replace('#', '').trim();
        if (clean.length === 3) {
          clean = clean.split('').map(function (c) { return c + c; }).join('');
        }
        clean = (clean + '000000').slice(0, 6);
        var r = parseInt(clean.slice(0, 2), 16) || 18;
        var g = parseInt(clean.slice(2, 4), 16) || 22;
        var b = parseInt(clean.slice(4, 6), 16) || 34;
        var a = typeof opacity === 'number' ? Math.max(0, Math.min(1, opacity)) : 0.9;
        return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
      }

      function genreGradient(genreId) {
        if (genreId === 'korku') {
          return 'radial-gradient(circle at 50% 30%, #2B1218 0%, #110A0E 55%, #070508 100%)';
        }
        if (genreId === 'komedi') {
          return 'radial-gradient(circle at 30% 25%, #2B3759 0%, #182036 55%, #0E1322 100%)';
        }
        if (genreId === 'bilim-kurgu') {
          return 'radial-gradient(circle at 70% 20%, #0D2B45 0%, #081726 55%, #040B14 100%)';
        }
        return 'radial-gradient(circle at 50% 20%, #242A3D 0%, #131724 58%, #0A0D15 100%)';
      }

      function resolveNextSceneAudio(currentAudioId, sceneObj) {
        if (!sceneObj) return currentAudioId;
        if (sceneObj.musicMode === 'mute') return null;
        if (sceneObj.musicMode === 'custom') return sceneObj.musicAssetId || null;
        return currentAudioId;
      }

      if (bgm) {
        bgm.onerror = function () {
          state.currentTrackId = null;
          bgm.removeAttribute('src');
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[TaleBound] Audio resource failed to decode or load.');
          }
        };
      }

      function syncAudio(targetAssetId) {
        if (!bgm) return;
        bgm.muted = state.muted;
        bgm.volume = Math.max(0, Math.min(1, state.volumePct / 100));
        bgm.preload = (!state.audioUnlocked || state.muted || state.volumePct <= 0) ? 'metadata' : 'auto';
        var safeAudioUrl = targetAssetId && tbHasOwn(assets, targetAssetId) && assets[targetAssetId] ? tbSanitizeMediaUrl(assets[targetAssetId].url, 'audio') : '';
        if (!targetAssetId || !safeAudioUrl) {
          bgm.pause();
          state.currentTrackId = null;
          return;
        }
        if (state.currentTrackId !== targetAssetId) {
          state.currentTrackId = targetAssetId;
          bgm.src = safeAudioUrl;
          bgm.currentTime = 0;
        }
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
          bgm.pause();
          return;
        }
        if (state.audioUnlocked && !state.muted && state.volumePct > 0) {
          var p = bgm.play();
          if (p && typeof p.catch === 'function') p.catch(function (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] BGM autoplay deferred:", err); });
        }
      }

      function createGenreFallbackDiv() {
        var div = document.createElement('div');
        div.className = 'bg-layer';
        div.style.background = genreGradient(theme.genreId);
        return div;
      }

      function createBgElement(assetId, bgEffect) {
        var entry = assetId && tbHasOwn(assets, assetId) ? assets[assetId] : null;
        var safeEntryUrl = entry ? tbSanitizeMediaUrl(entry.url, 'image') : '';
        var effActive = tbIsEffectActive(bgEffect);
        if (safeEntryUrl || effActive) {
          var img = document.createElement('img');
          img.className = 'bg-layer';
          img.decoding = 'async';
          img.alt = '';
          img.onerror = function () {
            if (img.parentNode) {
              img.parentNode.replaceChild(createGenreFallbackDiv(), img);
            }
          };
          if (safeEntryUrl) img.src = safeEntryUrl;
          if (tbNeedsCrisp(entry ? entry.pixelArt : false, bgEffect)) {
            img.style.imageRendering = 'pixelated';
          }
          if (effActive) {
            tbGetProcessedUrl(safeEntryUrl ? assetId : null, bgEffect, function (outUrl) {
              var safeProcessed = tbSanitizeMediaUrl(outUrl, 'image');
              if (safeProcessed && img.isConnected !== false) {
                img.src = safeProcessed;
              }
            });
          }
          return img;
        }
        return createGenreFallbackDiv();
      }

      var tbPreloadedUrls = {};
      var tbPreloadedCount = 0;

      function tbPreloadImageUrl(rawUrl) {
        if (!rawUrl || tbPreloadedCount >= 24 || typeof Image === 'undefined') return;
        var safeUrl = tbSanitizeMediaUrl(rawUrl, 'image');
        if (!safeUrl || tbHasOwn(tbPreloadedUrls, safeUrl)) return;
        tbPreloadedUrls[safeUrl] = true;
        tbPreloadedCount += 1;
        var img = new Image();
        img.decoding = 'async';
        img.src = safeUrl;
      }

      function tbPreloadSingleSceneMedia(sceneObj) {
        if (!sceneObj) return;
        if (sceneObj.backgroundAssetId && tbHasOwn(assets, sceneObj.backgroundAssetId)) {
          tbPreloadImageUrl(assets[sceneObj.backgroundAssetId].url);
        }
        if (Array.isArray(sceneObj.characters)) {
          for (var i = 0; i < sceneObj.characters.length; i++) {
            var ch = sceneObj.characters[i];
            if (ch && ch.assetId && tbHasOwn(assets, ch.assetId)) {
              tbPreloadImageUrl(assets[ch.assetId].url);
            }
          }
        }
      }

      function tbPreloadNextSceneAssets(curScene) {
        if (!curScene || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
        var nextIdx = resolveNextIndex(null, false);
        if (typeof nextIdx === 'number' && scenes[nextIdx]) {
          tbPreloadSingleSceneMedia(scenes[nextIdx]);
        }
        var choices = tbFilterPlayableChoices(curScene);
        for (var i = 0; i < choices.length && i < 2; i++) {
          var targetIdx = resolveNextIndex(choices[i].targetSceneId, true);
          if (typeof targetIdx === 'number' && scenes[targetIdx]) {
            tbPreloadSingleSceneMedia(scenes[targetIdx]);
          }
        }
      }

      function toggleFullscreenMode() {
        try {
          if (isFsActive()) {
            if (document.exitFullscreen) document.exitFullscreen().catch(function (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] exitFullscreen skipped:", err); });
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
          } else {
            if (viewportEl.requestFullscreen) viewportEl.requestFullscreen().catch(function (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] requestFullscreen skipped:", err); });
            else if (viewportEl.webkitRequestFullscreen) viewportEl.webkitRequestFullscreen();
          }
        } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] Fullscreen toggle failed:", err); }
      }

      function syncFullscreenLabels() {
        var L = getLabels();
        var btns = stage.querySelectorAll('[data-fs-btn]');
        var txt = isFsActive() ? L.exitFullscreen : L.fullscreen;
        for (var i = 0; i < btns.length; i++) {
          btns[i].textContent = txt;
        }
        fitStage();
      }

      document.addEventListener('fullscreenchange', syncFullscreenLabels);
      document.addEventListener('webkitfullscreenchange', syncFullscreenLabels);

      function styleHudBtn(btn) {
        btn.style.fontSize = metrics.hudFontPx + 'px';
        btn.style.padding = metrics.hudPadY + 'px ' + metrics.hudPadX + 'px';
      }

      function currentTrackForState() {
        if (state.screen === 'menu' || state.screen === 'settings' || state.screen === 'credits') {
          return mainMenu.musicAssetId || null;
        }
        if (state.screen === 'playing') {
          return state.activeAudioId;
        }
        return null;
      }

      function createLangSwitcher(compact) {
        if (languages.length <= 1) return null;
        var L = getLabels();
        if (switcherLayout === 'dropdown') {
          var dd = document.createElement('div');
          dd.className = 'lang-dropdown';
          var activeLangObj = languages[0];
          for (var i = 0; i < languages.length; i++) {
            if (languages[i].code === state.activeLang) {
              activeLangObj = languages[i];
              break;
            }
          }
          var trigger = document.createElement('button');
          trigger.type = 'button';
          trigger.className = 'lang-trigger';
          trigger.setAttribute('aria-haspopup', 'listbox');
          trigger.setAttribute('aria-expanded', 'false');
          trigger.setAttribute('aria-label', L.languageLabel);
          trigger.style.borderColor = tbColorWithAlpha(theme.borderColor, 0.67, '#64748b');
          trigger.style.color = theme.textColor || '#f8fafc';
          trigger.style.fontSize = (compact ? metrics.hudFontPx : Math.round(15 * unit)) + 'px';
          trigger.style.padding = compact
            ? (metrics.hudPadY + 'px ' + Math.max(10, Math.round(12 * unit)) + 'px')
            : (Math.round(8 * unit) + 'px ' + Math.round(14 * unit) + 'px');
          trigger.textContent = (activeLangObj ? activeLangObj.name : state.activeLang) + ' (' + state.activeLang.toUpperCase() + ') ▾';

          var menu = document.createElement('div');
          menu.className = 'lang-menu';
          menu.setAttribute('role', 'listbox');
          menu.style.borderColor = theme.borderColor || '#64748b';

          for (var k = 0; k < languages.length; k++) {
            (function (lang) {
              var active = lang.code === state.activeLang;
              var optBtn = document.createElement('button');
              optBtn.type = 'button';
              optBtn.className = 'lang-option';
              optBtn.setAttribute('role', 'option');
              optBtn.setAttribute('aria-selected', active ? 'true' : 'false');
              optBtn.style.fontSize = (compact ? metrics.hudFontPx : Math.round(15 * unit)) + 'px';
              optBtn.style.padding = Math.round(7 * unit) + 'px ' + Math.round(12 * unit) + 'px';
              if (active) {
                optBtn.style.backgroundColor = theme.accentColor || '#f5b041';
                optBtn.style.color = '#070a14';
              } else {
                optBtn.style.color = theme.textColor || '#f8fafc';
              }
              var nameSpan = document.createElement('span');
              nameSpan.textContent = lang.name;
              var codeSpan = document.createElement('span');
              codeSpan.style.opacity = '0.75';
              codeSpan.style.fontSize = '0.85em';
              codeSpan.textContent = lang.code.toUpperCase();
              optBtn.appendChild(nameSpan);
              optBtn.appendChild(codeSpan);
              optBtn.onclick = function (ev) {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                state.activeLang = lang.code;
                if (typeof lang.code === 'string' && /^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8}){0,3}$/.test(lang.code)) {
                  document.documentElement.lang = lang.code;
                }
                render();
              };
              menu.appendChild(optBtn);
            })(languages[k]);
          }

          trigger.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            var isOpen = menu.classList.contains('open');
            var allMenus = stage.querySelectorAll('.lang-menu.open');
            for (var m = 0; m < allMenus.length; m++) {
              allMenus[m].classList.remove('open');
            }
            if (!isOpen) {
              menu.classList.add('open');
              trigger.setAttribute('aria-expanded', 'true');
            } else {
              trigger.setAttribute('aria-expanded', 'false');
            }
          };

          dd.appendChild(trigger);
          dd.appendChild(menu);
          return dd;
        }

        var wrap = document.createElement('div');
        wrap.className = 'lang-bar';
        for (var j = 0; j < languages.length; j++) {
          (function (lang) {
            var active = state.activeLang === lang.code;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'lang-btn';
            btn.title = lang.name;
            btn.textContent = compact ? lang.code.toUpperCase() : (lang.name + ' (' + lang.code.toUpperCase() + ')');
            btn.style.fontSize = (compact ? Math.max(11, Math.round(13 * unit)) : Math.round(14 * unit)) + 'px';
            btn.style.padding = compact
              ? (Math.max(5, Math.round(6 * unit)) + 'px ' + Math.max(8, Math.round(10 * unit)) + 'px')
              : (Math.round(7 * unit) + 'px ' + Math.round(14 * unit) + 'px');
            btn.style.borderColor = active ? (theme.accentColor || '#f5b041') : 'rgba(255,255,255,0.22)';
            btn.style.backgroundColor = active ? (theme.accentColor || '#f5b041') : 'rgba(7,10,20,0.78)';
            btn.style.color = active ? '#070a14' : (theme.textColor || '#f8fafc');
            btn.onclick = function () {
              state.activeLang = lang.code;
              if (typeof lang.code === 'string' && /^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8}){0,3}$/.test(lang.code)) {
                document.documentElement.lang = lang.code;
              }
              render();
            };
            wrap.appendChild(btn);
          })(languages[j]);
        }
        return wrap;
      }

      function createHud(showMenuBtn) {
        var L = getLabels();
        var hud = document.createElement('div');
        hud.className = 'hud';

        var langCtrl = createLangSwitcher(true);
        if (langCtrl) {
          hud.appendChild(langCtrl);
        }

        var fsBtn = document.createElement('button');
        fsBtn.type = 'button';
        fsBtn.className = 'hud-btn';
        fsBtn.setAttribute('data-fs-btn', '1');
        styleHudBtn(fsBtn);
        fsBtn.textContent = isFsActive() ? L.exitFullscreen : L.fullscreen;
        fsBtn.onclick = function () {
          toggleFullscreenMode();
        };
        hud.appendChild(fsBtn);

        var muteBtn = document.createElement('button');
        muteBtn.type = 'button';
        muteBtn.className = 'hud-btn';
        muteBtn.setAttribute('data-hud-mute', '1');
        styleHudBtn(muteBtn);
        muteBtn.textContent = state.muted ? L.unmute : L.mute;
        muteBtn.onclick = function () {
          unlockTwAudio();
          state.muted = !state.muted;
          if (!state.muted && state.volumePct === 0) state.volumePct = 50;
          state.audioUnlocked = true;
          if (state.muted) {
            bgm.pause();
          } else {
            syncAudio(currentTrackForState());
          }
          tbSavePrefs();
          if (state.screen === 'settings') {
            render();
          } else {
            muteBtn.textContent = state.muted ? L.unmute : L.mute;
          }
        };
        hud.appendChild(muteBtn);

        if (showMenuBtn) {
          var sysBtn = document.createElement('button');
          sysBtn.type = 'button';
          sysBtn.className = 'hud-btn';
          if (state.screen === 'playing') {
            sysBtn.setAttribute('data-hud-menu', '1');
          }
          styleHudBtn(sysBtn);
          sysBtn.textContent = (state.screen === 'playing') ? L.menuBtn : L.homeBtn;
          sysBtn.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            if (state.screen === 'playing') {
              state.autoPlay = false;
              state.skipRead = false;
              state.activeModal = state.activeModal === 'menu' ? null : 'menu';
              if (typeof renderModalOnly === 'function') { renderModalOnly(); } else { render(); }
            } else {
              state.history = [];
              state.dialogueLog = [];
              state.variables = {};
              state.activeModal = null;
              state.autoPlay = false;
              state.skipRead = false;
              state.sceneIndex = 0;
              state.activeAudioId = mainMenu.musicAssetId || null;
              state.screen = 'menu';
              render();
            }
          };
          hud.appendChild(sysBtn);
        }
        return hud;
      }

      function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
      }

      function tbStartNewGame() {
        unlockTwAudio();
        state.audioUnlocked = true;
        state.history = [];
        state.dialogueLog = [];
        state.variables = {};
        state.lastCompletedAt = 0;
        state.currentDialogueCompleted = false;
        state.forceCompleteAfterLoad = false;
        state.pendingOverwriteSlot = null;
        state.pendingImportData = null;
        state.importError = '';
        state.autoPlay = false;
        state.skipRead = false;
        state.activeModal = null;
        if (scenes.length === 0) {
          state.screen = 'ended';
        } else {
          state.sceneIndex = 0;
          if (scenes[0] && Array.isArray(scenes[0].variableEffects)) {
            state.variables = tbApplyEffects(state.variables, scenes[0].variableEffects);
          }
          state.activeAudioId = resolveNextSceneAudio(mainMenu.musicAssetId || null, scenes[0]);
          state.screen = 'playing';
        }
        render();
      }

      function goToNextScene(targetId, isChoice, choiceObj, choiceLabelTaken) {
        var cur = scenes[state.sceneIndex];
        if (cur) {
          var resolved = resolveSceneText(cur);
          var fullText = (resolved.dialogueText && resolved.dialogueText.trim()) || '';
          tbAppendDialogueLog(cur, resolved.speakerName, fullText, choiceLabelTaken);
          tbMarkSceneRead(cur.id);
        }

        var nextIdx = resolveNextIndex(targetId, isChoice);
        if (nextIdx === 'ended') {
          state.autoPlay = false;
          state.skipRead = false;
          state.activeModal = null;
          state.screen = 'ended';
        } else {
          state.history.push({
            sceneIndex: state.sceneIndex,
            audioId: state.activeAudioId,
            variables: tbSanitizeVars(state.variables),
            dialogueLogLength: state.dialogueLog.length
          });
          if (isChoice && choiceObj && Array.isArray(choiceObj.variableEffects)) {
            state.variables = tbApplyEffects(state.variables, choiceObj.variableEffects);
          }
          var nextScene = scenes[nextIdx];
          if (nextScene && Array.isArray(nextScene.variableEffects)) {
            state.variables = tbApplyEffects(state.variables, nextScene.variableEffects);
          }
          state.sceneIndex = nextIdx;
          state.activeAudioId = resolveNextSceneAudio(state.activeAudioId, nextScene);
          state.lastCompletedAt = 0;
          state.currentDialogueCompleted = false;
          state.forceCompleteAfterLoad = false;
          state.screen = 'playing';
          tbAutoSave();
        }
        render();
      }

      function goBackScene() {
        unlockTwAudio();
        state.autoPlay = false;
        state.skipRead = false;
        if (state.history.length > 0) {
          var prevEntry = state.history.pop();
          state.sceneIndex = prevEntry.sceneIndex;
          state.activeAudioId = prevEntry.audioId;
          state.variables = tbSanitizeVars(prevEntry.variables);
          if (typeof prevEntry.dialogueLogLength === 'number') {
            state.dialogueLog = state.dialogueLog.slice(0, Math.max(0, prevEntry.dialogueLogLength - 1));
            if (state.dialogueLog.length > 0) {
              delete state.dialogueLog[state.dialogueLog.length - 1].choiceTaken;
            }
          }
          state.lastCompletedAt = 0;
          render();
        } else if (state.sceneIndex > 0) {
          state.sceneIndex -= 1;
          if (state.dialogueLog.length > 0) {
            state.dialogueLog = state.dialogueLog.slice(0, -1);
            if (state.dialogueLog.length > 0) {
              delete state.dialogueLog[state.dialogueLog.length - 1].choiceTaken;
            }
          }
          var fallbackAudio = mainMenu.musicAssetId || null;
          for (var bi = 0; bi <= state.sceneIndex; bi++) {
            fallbackAudio = resolveNextSceneAudio(fallbackAudio, scenes[bi]);
          }
          state.activeAudioId = fallbackAudio;
          state.lastCompletedAt = 0;
          render();
        }
      }

      var currentAdvanceHandler = null;

      function hasValidDevIntro() {
        var id = mainMenu && mainMenu.introAssetId;
        return Boolean(id && tbHasOwn(assets, id) && assets[id] && assets[id].url);
      }

      function skipActiveIntro() {
        if (state.screen === 'engine-intro') {
          state.screen = hasValidDevIntro() ? 'dev-intro' : 'menu';
          render();
        } else if (state.screen === 'dev-intro') {
          state.screen = 'menu';
          render();
        }
      }

      function resolveEngineIntroDurationMs() {
        var raw = typeof DATA.engineIntroDurationMs === 'number' ? DATA.engineIntroDurationMs : 3500;
        if (isNaN(raw) || !isFinite(raw)) return 3500;
        return Math.max(1000, Math.min(3500, Math.round(raw)));
      }

      function resolveDevIntroDurationMs() {
        var rawSec = mainMenu && typeof mainMenu.introDurationSec === 'number' ? mainMenu.introDurationSec : 3;
        if (isNaN(rawSec) || !isFinite(rawSec)) rawSec = 3;
        var clampedSec = Math.round(Math.max(0.5, Math.min(120, rawSec)) * 10) / 10;
        return Math.round(clampedSec * 1000);
      }

      var currentResumeAutoSkipHandler = null;
      var bgmPausedByVisibility = false;

      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'hidden') {
            suspendTwAudio();
            if (fitStageRafId && typeof window.cancelAnimationFrame === 'function') {
              window.cancelAnimationFrame(fitStageRafId);
              fitStageRafId = 0;
            }
            if (state.autoTimerId) {
              clearTimeout(state.autoTimerId);
              state.autoTimerId = 0;
            }
            if (state.skipTimerId) {
              clearTimeout(state.skipTimerId);
              state.skipTimerId = 0;
            }
            if (bgm && !bgm.paused) {
              bgmPausedByVisibility = true;
              bgm.pause();
            }
          } else {
            if (bgmPausedByVisibility) {
              bgmPausedByVisibility = false;
              syncAudio(currentTrackForState());
            }
            if (state.screen === 'playing' && !state.activeModal && typeof currentResumeAutoSkipHandler === 'function') {
              currentResumeAutoSkipHandler();
            }
          }
        });
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pagehide', function () {
          suspendTwAudio();
          if (state.rafId && typeof window.cancelAnimationFrame === 'function') {
            window.cancelAnimationFrame(state.rafId);
            state.rafId = 0;
          }
          if (fitStageRafId && typeof window.cancelAnimationFrame === 'function') {
            window.cancelAnimationFrame(fitStageRafId);
            fitStageRafId = 0;
          }
          if (state.twTimerId) { clearTimeout(state.twTimerId); state.twTimerId = 0; }
          if (state.autoTimerId) { clearTimeout(state.autoTimerId); state.autoTimerId = 0; }
          if (state.skipTimerId) { clearTimeout(state.skipTimerId); state.skipTimerId = 0; }
          if (state.toastTimerId) { clearTimeout(state.toastTimerId); state.toastTimerId = 0; }
          if (state.introFadeTimerId) { clearTimeout(state.introFadeTimerId); state.introFadeTimerId = 0; }
          if (state.introDoneTimerId) { clearTimeout(state.introDoneTimerId); state.introDoneTimerId = 0; }
          if (bgm) {
            bgm.pause();
            bgm.removeAttribute('src');
            if (typeof bgm.load === 'function') {
              try { bgm.load(); } catch (e) {}
            }
          }
        });
      }
`;

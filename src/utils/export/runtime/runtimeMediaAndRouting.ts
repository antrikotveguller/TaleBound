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
      window.addEventListener('resize', fitStage);

      var primaryLang = DATA.gameLanguage || 'tr';
      var languages = Array.isArray(DATA.languages) && DATA.languages.length > 0
        ? DATA.languages
        : [{ code: primaryLang, name: (primaryLang === 'en' ? 'English' : 'Türkçe') }];
      var switcherLayout = DATA.languageSwitcherLayout === 'dropdown' ? 'dropdown' : 'buttons';
      var initAudio = DATA.audioSettings || {};
      var initVolume = typeof initAudio.volume === 'number'
        ? Math.max(0, Math.min(100, Math.round(initAudio.volume)))
        : 80;

      var state = {
        screen: 'engine-intro',
        sceneIndex: 0,
        history: [],
        activeAudioId: mainMenu.musicAssetId || null,
        muted: Boolean(initAudio.muted),
        volumePct: initVolume,
        activeLang: primaryLang,
        audioUnlocked: false,
        currentTrackId: null,
        rafId: 0,
        twTimerId: 0,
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
        return {
          gameTitle: pickContent('gameTitle', ''),
          gameSubtitle: pickContent('gameSubtitle', ''),
          startButtonText: pickLabel('startButtonText'),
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

      function getTwAudioCtx() {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!twAudioCtx) twAudioCtx = new Ctx();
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

      function playTwSound(soundId) {
        var vol = Math.max(0, Math.min(1, state.volumePct / 100));
        if (state.muted || vol <= 0 || !soundId || soundId === 'none') return;
        var ctx = getTwAudioCtx();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function (err) { if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] Typewriter audio resume skipped:", err); });
        }
        if (ctx.state !== 'running') return;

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
        bgm.muted = state.muted;
        bgm.volume = Math.max(0, Math.min(1, state.volumePct / 100));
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
          if (state.screen === 'settings') {
            render();
          } else {
            muteBtn.textContent = state.muted ? L.unmute : L.mute;
          }
        };
        hud.appendChild(muteBtn);

        if (showMenuBtn) {
          var homeBtn = document.createElement('button');
          homeBtn.type = 'button';
          homeBtn.className = 'hud-btn';
          styleHudBtn(homeBtn);
          homeBtn.textContent = L.homeBtn;
          homeBtn.onclick = function () {
            state.history = [];
            state.sceneIndex = 0;
            state.activeAudioId = mainMenu.musicAssetId || null;
            state.screen = 'menu';
            render();
          };
          hud.appendChild(homeBtn);
        }
        return hud;
      }

      function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
      }

      function goToNextScene(targetId, isChoice) {
        var nextIdx = resolveNextIndex(targetId, isChoice);
        if (nextIdx === 'ended') {
          state.screen = 'ended';
        } else {
          state.history.push({ sceneIndex: state.sceneIndex, audioId: state.activeAudioId });
          state.sceneIndex = nextIdx;
          state.activeAudioId = resolveNextSceneAudio(state.activeAudioId, scenes[nextIdx]);
          state.screen = 'playing';
        }
        render();
      }

      function goBackScene() {
        unlockTwAudio();
        if (state.history.length > 0) {
          var prevEntry = state.history.pop();
          state.sceneIndex = prevEntry.sceneIndex;
          state.activeAudioId = prevEntry.audioId;
        } else if (state.sceneIndex > 0) {
          state.sceneIndex -= 1;
          var fallbackAudio = mainMenu.musicAssetId || null;
          for (var bi = 0; bi <= state.sceneIndex; bi++) {
            fallbackAudio = resolveNextSceneAudio(fallbackAudio, scenes[bi]);
          }
          state.activeAudioId = fallbackAudio;
        } else {
          state.activeAudioId = mainMenu.musicAssetId || null;
          state.screen = 'menu';
        }
        render();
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
`;

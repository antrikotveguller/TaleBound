/**
 * Export runtime section 3: stage screen renderer (intro, dev-intro, menu,
 * settings, credits, scene, ended) and keyboard/document interaction handlers.
 */
export const RUNTIME_RENDERER_JS = `      function render() {
        if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        if (state.twTimerId) {
          clearTimeout(state.twTimerId);
          state.twTimerId = 0;
        }
        if (state.introFadeTimerId) {
          clearTimeout(state.introFadeTimerId);
          state.introFadeTimerId = 0;
        }
        if (state.introDoneTimerId) {
          clearTimeout(state.introDoneTimerId);
          state.introDoneTimerId = 0;
        }
        currentAdvanceHandler = null;
        if (typeof syncDocumentDirection === 'function') {
          syncDocumentDirection(state.activeLang);
        }
        tbClearNode(stage);

        var L = getLabels();
        var dlgBg = hexToRgba(theme.dialogueBgColor, theme.dialogueOpacity);

        if (state.screen === 'engine-intro') {
          syncAudio(null);
          var engineScreen = document.createElement('div');
          engineScreen.className = 'tb-intro-screen';
          engineScreen.style.cursor = 'pointer';
          engineScreen.setAttribute('aria-label', 'TaleBound Engine Intro');
          engineScreen.onclick = function () {
            skipActiveIntro();
          };

          var center = document.createElement('div');
          center.className = 'tb-intro-center';

          var logoWrap = document.createElement('div');
          logoWrap.className = 'tb-intro-logo-wrap';

          var logoSizePx = Math.round(310 * unit);
          var renderFallbackLogo = function () {
            tbClearNode(logoWrap);
            var fb = document.createElement('div');
            fb.className = 'tb-intro-fallback';
            fb.style.width = Math.round(300 * unit) + 'px';
            fb.style.height = Math.round(300 * unit) + 'px';

            var fbTitle = document.createElement('span');
            fbTitle.style.fontSize = Math.round(30 * unit) + 'px';
            fbTitle.style.fontWeight = '700';
            fbTitle.style.letterSpacing = '-0.02em';
            fbTitle.style.color = '#EED9B7';
            fbTitle.textContent = 'TaleBound';

            var fbSub = document.createElement('span');
            fbSub.style.marginTop = Math.round(8 * unit) + 'px';
            fbSub.style.fontSize = Math.round(12 * unit) + 'px';
            fbSub.style.color = '#CE975A';
            fbSub.textContent = 'Visual Novel Engine';

            fb.appendChild(fbTitle);
            fb.appendChild(fbSub);
            logoWrap.appendChild(fb);
          };

          var safeLogoSrc = tbSanitizeMediaUrl(DATA.engineLogoSrc, 'image');
          if (safeLogoSrc) {
            var logoImg = document.createElement('img');
            logoImg.className = 'tb-intro-logo-img';
            logoImg.alt = 'TaleBound pixel art logo';
            logoImg.src = safeLogoSrc;
            logoImg.style.width = logoSizePx + 'px';
            logoImg.style.height = logoSizePx + 'px';
            logoImg.onerror = renderFallbackLogo;
            logoWrap.appendChild(logoImg);
          } else {
            renderFallbackLogo();
          }

          center.appendChild(logoWrap);
          engineScreen.appendChild(center);

          var engSkipHint = document.createElement('div');
          engSkipHint.className = 'tb-intro-skip-hint';
          engSkipHint.style.bottom = Math.max(14, Math.round(22 * unit)) + 'px';
          engSkipHint.style.fontSize = Math.max(11, Math.round(13 * unit)) + 'px';
          engSkipHint.textContent = L.introSkipHint || 'Click anywhere or press Esc to skip';
          engineScreen.appendChild(engSkipHint);

          stage.appendChild(engineScreen);

          var engineDurMs = resolveEngineIntroDurationMs();
          var rawFadeStart = typeof DATA.engineIntroFadeStartMs === 'number' ? DATA.engineIntroFadeStartMs : 2700;
          var fadeStartMs = Math.min(rawFadeStart, engineDurMs - 400);

          state.introFadeTimerId = window.setTimeout(function () {
            engineScreen.classList.add('fading');
          }, fadeStartMs);

          state.introDoneTimerId = window.setTimeout(function () {
            state.screen = hasValidDevIntro() ? 'dev-intro' : 'menu';
            render();
          }, engineDurMs);
          return;
        }

        if (state.screen === 'dev-intro') {
          syncAudio(null);
          if (!hasValidDevIntro()) {
            state.screen = 'menu';
            render();
            return;
          }
          var devEntry = assets[mainMenu.introAssetId];
          var devScreen = document.createElement('div');
          devScreen.className = 'tb-dev-intro-screen';
          devScreen.style.cursor = 'pointer';
          devScreen.onclick = function () {
            skipActiveIntro();
          };

          var devImg = document.createElement('img');
          devImg.className = 'tb-dev-intro-img';
          var safeDevUrl = devEntry ? tbSanitizeMediaUrl(devEntry.url, 'image') : '';
          devImg.src = safeDevUrl;
          devImg.alt = '';
          devImg.onerror = function () {
            if (state.screen === 'dev-intro') {
              skipActiveIntro();
            }
          };
          if (devEntry && devEntry.pixelArt) {
            devImg.style.imageRendering = 'pixelated';
          }
          devScreen.appendChild(devImg);

          var devSkipHint = document.createElement('div');
          devSkipHint.className = 'tb-intro-skip-hint';
          devSkipHint.style.bottom = Math.max(14, Math.round(22 * unit)) + 'px';
          devSkipHint.style.fontSize = Math.max(11, Math.round(13 * unit)) + 'px';
          devSkipHint.textContent = L.introSkipHint || 'Click anywhere or press Esc to skip';
          devScreen.appendChild(devSkipHint);

          stage.appendChild(devScreen);

          var devMs = resolveDevIntroDurationMs();
          var devFadeLead = Math.min(450, Math.round(devMs * 0.25));
          state.introFadeTimerId = window.setTimeout(function () {
            devScreen.classList.add('fading');
          }, Math.max(0, devMs - devFadeLead));
          state.introDoneTimerId = window.setTimeout(function () {
            state.screen = 'menu';
            render();
          }, devMs);
          return;
        }

        var resolvedMenu = resolveMenuTexts();
        document.title = resolvedMenu.gameTitle || L.defaultTitle;

        if (state.screen === 'menu') {
          syncAudio(mainMenu.musicAssetId || null);
          stage.appendChild(createBgElement(mainMenu.backgroundAssetId, mainMenu.backgroundEffect));
          var scrim = document.createElement('div');
          scrim.className = 'scrim';
          stage.appendChild(scrim);
          stage.appendChild(createHud(false));

          var wrap = document.createElement('div');
          wrap.className = 'menu-overlay';
          wrap.style.padding = '0 ' + Math.round(res.width * 0.07) + 'px';

          if (resolvedMenu.gameTitle && resolvedMenu.gameTitle.trim()) {
            var h1 = document.createElement('h1');
            h1.className = 'menu-title';
            h1.style.color = theme.textColor || '#f1f5f9';
            h1.style.fontSize = metrics.menuTitlePx + 'px';
            h1.textContent = resolvedMenu.gameTitle;
            wrap.appendChild(h1);
          }

          if (resolvedMenu.gameSubtitle) {
            var sub = document.createElement('p');
            sub.className = 'menu-subtitle';
            sub.style.color = theme.textColor || '#f1f5f9';
            sub.style.fontSize = metrics.menuSubtitlePx + 'px';
            sub.textContent = resolvedMenu.gameSubtitle;
            wrap.appendChild(sub);
          }

          var actions = document.createElement('div');
          actions.className = 'menu-actions';
          actions.style.marginTop = Math.round(34 * unit) + 'px';
          actions.style.alignItems = tbMenuAlignItems(mainMenu.buttonAlign);

          var actionsCol = document.createElement('div');
          actionsCol.className = 'menu-actions-col';
          actionsCol.style.gap = Math.round(14 * unit) + 'px';
          actionsCol.style.minWidth = Math.round(240 * unit) + 'px';
          actionsCol.style.maxWidth = Math.round(400 * unit) + 'px';

          var startBtn = document.createElement('button');
          startBtn.type = 'button';
          startBtn.className = 'tb-menu-btn start-btn';
          startBtn.textContent = resolvedMenu.startButtonText || L.defaultStartBtn;
          tbApplyMenuButtonStyle(startBtn, mainMenu, theme, true);
          startBtn.style.padding = metrics.menuBtnPadY + 'px ' + metrics.menuBtnPadX + 'px';
          startBtn.style.fontSize = metrics.menuBtnFontPx + 'px';
          startBtn.onclick = function () {
            unlockTwAudio();
            state.audioUnlocked = true;
            state.history = [];
            if (scenes.length === 0) {
              state.screen = 'ended';
            } else {
              state.sceneIndex = 0;
              state.activeAudioId = resolveNextSceneAudio(mainMenu.musicAssetId || null, scenes[0]);
              state.screen = 'playing';
            }
            render();
          };
          actionsCol.appendChild(startBtn);

          if (mainMenu.showSettingsButton !== false) {
            var settingsBtn = document.createElement('button');
            settingsBtn.type = 'button';
            settingsBtn.className = 'tb-menu-btn menu-secondary-btn';
            settingsBtn.textContent = (resolvedMenu.settingsButtonText && resolvedMenu.settingsButtonText.trim()) || L.defaultSettingsBtn;
            tbApplyMenuButtonStyle(settingsBtn, mainMenu, theme, false);
            settingsBtn.style.padding = metrics.menuBtnPadY + 'px ' + Math.round(22 * unit) + 'px';
            settingsBtn.style.fontSize = Math.round(17 * unit) + 'px';
            settingsBtn.onclick = function () {
              unlockTwAudio();
              state.screen = 'settings';
              render();
            };
            actionsCol.appendChild(settingsBtn);
          }

          if (mainMenu.showCreditsButton !== false) {
            var creditsBtn = document.createElement('button');
            creditsBtn.type = 'button';
            creditsBtn.className = 'tb-menu-btn menu-secondary-btn';
            creditsBtn.textContent = (resolvedMenu.creditsButtonText && resolvedMenu.creditsButtonText.trim()) || L.defaultCreditsBtn;
            tbApplyMenuButtonStyle(creditsBtn, mainMenu, theme, false);
            creditsBtn.style.padding = metrics.menuBtnPadY + 'px ' + Math.round(22 * unit) + 'px';
            creditsBtn.style.fontSize = Math.round(17 * unit) + 'px';
            creditsBtn.onclick = function () {
              unlockTwAudio();
              state.screen = 'credits';
              render();
            };
            actionsCol.appendChild(creditsBtn);
          }

          actions.appendChild(actionsCol);
          wrap.appendChild(actions);
          stage.appendChild(wrap);
          return;
        }

        if (state.screen === 'settings') {
          syncAudio(mainMenu.musicAssetId || null);
          stage.appendChild(createBgElement(mainMenu.backgroundAssetId, mainMenu.backgroundEffect));
          var sScrim = document.createElement('div');
          sScrim.className = 'scrim';
          stage.appendChild(sScrim);
          stage.appendChild(createHud(true));

          var sOverlay = document.createElement('div');
          sOverlay.className = 'panel-overlay';
          sOverlay.style.padding = Math.round(24 * unit) + 'px';

          var sCard = document.createElement('div');
          sCard.className = 'panel-card';
          tbApplyBoxStyle(sCard, theme.dialogueBorderStyle, theme.borderColor || '#64748b', dlgBg, 'card', false);
          sCard.style.color = theme.textColor || '#f1f5f9';
          sCard.style.padding = Math.round(26 * unit) + 'px ' + Math.round(30 * unit) + 'px';

          var sHead = document.createElement('div');
          sHead.className = 'panel-head';
          sHead.style.paddingBottom = Math.round(14 * unit) + 'px';
          sHead.style.marginBottom = Math.round(18 * unit) + 'px';

          var sTitle = document.createElement('h2');
          sTitle.style.margin = '0';
          sTitle.style.color = theme.accentColor || '#f5b041';
          sTitle.style.fontSize = Math.round(28 * unit) + 'px';
          sTitle.textContent = (resolvedMenu.settingsButtonText && resolvedMenu.settingsButtonText.trim()) || L.settingsTitle;
          sHead.appendChild(sTitle);

          var sBackBtn = document.createElement('button');
          sBackBtn.type = 'button';
          sBackBtn.className = 'nav-btn';
          sBackBtn.style.backgroundColor = 'transparent';
          sBackBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
          sBackBtn.style.color = theme.textColor || '#f1f5f9';
          sBackBtn.style.padding = Math.round(7 * unit) + 'px ' + Math.round(14 * unit) + 'px';
          sBackBtn.style.fontSize = Math.round(15 * unit) + 'px';
          sBackBtn.textContent = L.backToMenu;
          sBackBtn.onclick = function () {
            state.screen = 'menu';
            render();
          };
          sHead.appendChild(sBackBtn);
          sCard.appendChild(sHead);

          var sList = document.createElement('div');
          sList.className = 'panel-list';
          sList.style.gap = Math.round(14 * unit) + 'px';

          // Mute toggle row
          var muteRow = document.createElement('div');
          muteRow.className = 'panel-row panel-row-flex';
          muteRow.style.padding = Math.round(12 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          var muteLabel = document.createElement('span');
          muteLabel.style.fontWeight = '600';
          muteLabel.style.fontSize = Math.round(17 * unit) + 'px';
          muteLabel.textContent = L.soundLabel;
          muteRow.appendChild(muteLabel);

          var sMuteBtn = document.createElement('button');
          sMuteBtn.type = 'button';
          sMuteBtn.className = 'nav-btn';
          sMuteBtn.style.padding = Math.round(8 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          sMuteBtn.style.fontSize = Math.round(15 * unit) + 'px';

          function syncSettingsAudioControls() {
            var effectivePct = state.muted ? 0 : state.volumePct;
            volValEl.textContent = effectivePct + '%';
            volRange.value = String(effectivePct);
            sMuteBtn.textContent = state.muted ? L.soundOff : L.soundOn;
            sMuteBtn.style.border = '1px solid ' + (state.muted ? (theme.borderColor || '#64748b') : (theme.accentColor || '#f5b041'));
            sMuteBtn.style.backgroundColor = state.muted ? 'rgba(0,0,0,0.45)' : (theme.accentColor || '#f5b041');
            sMuteBtn.style.color = state.muted ? (theme.textColor || '#f1f5f9') : '#070a14';
            var hudMute = stage.querySelector('[data-hud-mute]');
            if (hudMute) hudMute.textContent = state.muted ? L.unmute : L.mute;
          }

          sMuteBtn.onclick = function () {
            unlockTwAudio();
            state.muted = !state.muted;
            if (!state.muted && state.volumePct === 0) state.volumePct = 50;
            state.audioUnlocked = true;
            if (state.muted) {
              bgm.pause();
            } else {
              syncAudio(mainMenu.musicAssetId || null);
            }
            syncSettingsAudioControls();
          };
          muteRow.appendChild(sMuteBtn);
          sList.appendChild(muteRow);

          // Volume slider row
          var volRow = document.createElement('div');
          volRow.className = 'panel-row';
          volRow.style.padding = Math.round(12 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          var volHead = document.createElement('div');
          volHead.className = 'panel-row-flex';
          var volLabelEl = document.createElement('span');
          volLabelEl.style.fontWeight = '600';
          volLabelEl.style.fontSize = Math.round(17 * unit) + 'px';
          volLabelEl.textContent = L.volumeLabel;
          var volValEl = document.createElement('span');
          volValEl.style.fontWeight = '700';
          volValEl.style.color = theme.accentColor || '#f5b041';
          volValEl.style.fontSize = Math.round(16 * unit) + 'px';
          volHead.appendChild(volLabelEl);
          volHead.appendChild(volValEl);
          volRow.appendChild(volHead);

          var volRange = document.createElement('input');
          volRange.type = 'range';
          volRange.min = '0';
          volRange.max = '100';
          volRange.step = '1';
          volRange.className = 'volume-range';
          volRange.setAttribute('aria-label', L.volumeLabel);
          volRange.style.accentColor = theme.accentColor || '#f5b041';
          volRange.oninput = function () {
            unlockTwAudio();
            var val = Math.max(0, Math.min(100, Math.round(Number(volRange.value) || 0)));
            state.volumePct = val;
            state.muted = val === 0;
            state.audioUnlocked = true;
            bgm.volume = val / 100;
            bgm.muted = state.muted;
            if (!state.muted && val > 0 && mainMenu.musicAssetId && assets[mainMenu.musicAssetId] && bgm.paused) {
              syncAudio(mainMenu.musicAssetId);
            } else if (state.muted) {
              bgm.pause();
            }
            syncSettingsAudioControls();
          };
          volRow.appendChild(volRange);
          sList.appendChild(volRow);

          syncSettingsAudioControls();

          // Language selection row
          if (languages.length > 1) {
            var langRow = document.createElement('div');
            langRow.className = 'panel-row panel-row-flex';
            langRow.style.padding = Math.round(12 * unit) + 'px ' + Math.round(16 * unit) + 'px';
            var langLbl = document.createElement('span');
            langLbl.style.fontWeight = '600';
            langLbl.style.fontSize = Math.round(17 * unit) + 'px';
            langLbl.textContent = L.languageLabel;
            langRow.appendChild(langLbl);
            var fullLangCtrl = createLangSwitcher(false);
            if (fullLangCtrl) langRow.appendChild(fullLangCtrl);
            sList.appendChild(langRow);
          }

          // Fullscreen shortcut row
          var fsRow = document.createElement('div');
          fsRow.className = 'panel-row panel-row-flex';
          fsRow.style.padding = Math.round(12 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          var fsLbl = document.createElement('span');
          fsLbl.style.fontWeight = '600';
          fsLbl.style.fontSize = Math.round(17 * unit) + 'px';
          fsLbl.textContent = L.fullscreen;
          fsRow.appendChild(fsLbl);
          var fsPanelBtn = document.createElement('button');
          fsPanelBtn.type = 'button';
          fsPanelBtn.className = 'nav-btn';
          fsPanelBtn.setAttribute('data-fs-btn', '1');
          fsPanelBtn.style.backgroundColor = 'transparent';
          fsPanelBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
          fsPanelBtn.style.color = theme.textColor || '#f1f5f9';
          fsPanelBtn.style.padding = Math.round(8 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          fsPanelBtn.style.fontSize = Math.round(15 * unit) + 'px';
          fsPanelBtn.textContent = isFsActive() ? L.exitFullscreen : L.fullscreen;
          fsPanelBtn.onclick = function () {
            toggleFullscreenMode();
          };
          fsRow.appendChild(fsPanelBtn);
          sList.appendChild(fsRow);

          sCard.appendChild(sList);
          sOverlay.appendChild(sCard);
          stage.appendChild(sOverlay);
          return;
        }

        if (state.screen === 'credits') {
          syncAudio(mainMenu.musicAssetId || null);
          stage.appendChild(createBgElement(mainMenu.backgroundAssetId, mainMenu.backgroundEffect));
          var cScrim = document.createElement('div');
          cScrim.className = 'scrim';
          stage.appendChild(cScrim);
          stage.appendChild(createHud(true));

          var cOverlay = document.createElement('div');
          cOverlay.className = 'panel-overlay';
          cOverlay.style.padding = Math.round(24 * unit) + 'px';

          var cCard = document.createElement('div');
          cCard.className = 'panel-card';
          tbApplyBoxStyle(cCard, theme.dialogueBorderStyle, theme.borderColor || '#64748b', dlgBg, 'card', false);
          cCard.style.color = theme.textColor || '#f1f5f9';
          cCard.style.padding = Math.round(26 * unit) + 'px ' + Math.round(30 * unit) + 'px';

          var cHead = document.createElement('div');
          cHead.className = 'panel-head';
          cHead.style.paddingBottom = Math.round(14 * unit) + 'px';
          cHead.style.marginBottom = Math.round(18 * unit) + 'px';

          var cTitle = document.createElement('h2');
          cTitle.style.margin = '0';
          cTitle.style.color = theme.accentColor || '#f5b041';
          cTitle.style.fontSize = Math.round(28 * unit) + 'px';
          cTitle.textContent = (resolvedMenu.creditsTitle && resolvedMenu.creditsTitle.trim()) || L.creditsTitleFallback;
          cHead.appendChild(cTitle);

          var cBackBtn = document.createElement('button');
          cBackBtn.type = 'button';
          cBackBtn.className = 'nav-btn';
          cBackBtn.style.backgroundColor = 'transparent';
          cBackBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
          cBackBtn.style.color = theme.textColor || '#f1f5f9';
          cBackBtn.style.padding = Math.round(7 * unit) + 'px ' + Math.round(14 * unit) + 'px';
          cBackBtn.style.fontSize = Math.round(15 * unit) + 'px';
          cBackBtn.textContent = L.backToMenu;
          cBackBtn.onclick = function () {
            state.screen = 'menu';
            render();
          };
          cHead.appendChild(cBackBtn);
          cCard.appendChild(cHead);

          var rawRows = [
            { label: resolvedMenu.creditsAuthorLabel || '', text: resolvedMenu.creditsAuthorText || '' },
            { label: resolvedMenu.creditsMediaLabel || '', text: resolvedMenu.creditsMediaText || '' },
            { label: resolvedMenu.creditsThanksLabel || '', text: resolvedMenu.creditsThanksText || '' }
          ];
          var popRows = [];
          for (var rIdx = 0; rIdx < rawRows.length; rIdx++) {
            if (rawRows[rIdx].text && rawRows[rIdx].text.trim().length > 0) {
              popRows.push(rawRows[rIdx]);
            }
          }
          var extraText = (resolvedMenu.creditsExtraText && resolvedMenu.creditsExtraText.trim()) || '';

          if (popRows.length > 0 || extraText.length > 0) {
            var cList = document.createElement('div');
            cList.className = 'panel-list';
            cList.style.gap = Math.round(12 * unit) + 'px';
            for (var pIdx = 0; pIdx < popRows.length; pIdx++) {
              var cRow = document.createElement('div');
              cRow.className = 'panel-row';
              cRow.style.padding = Math.round(12 * unit) + 'px ' + Math.round(16 * unit) + 'px';
              if (popRows[pIdx].label.trim()) {
                var cLbl = document.createElement('div');
                cLbl.style.color = theme.accentColor || '#f5b041';
                cLbl.style.fontWeight = '600';
                cLbl.style.fontSize = Math.round(14 * unit) + 'px';
                cLbl.textContent = popRows[pIdx].label.trim();
                cRow.appendChild(cLbl);
              }
              var cVal = document.createElement('div');
              cVal.className = 'panel-row-value';
              cVal.style.marginTop = '4px';
              cVal.style.fontSize = Math.round(18 * unit) + 'px';
              cVal.textContent = popRows[pIdx].text.trim();
              cRow.appendChild(cVal);
              cList.appendChild(cRow);
            }
            if (extraText.length > 0) {
              var extraRow = document.createElement('div');
              extraRow.className = 'panel-row panel-row-value';
              extraRow.style.padding = Math.round(12 * unit) + 'px ' + Math.round(16 * unit) + 'px';
              extraRow.style.fontSize = Math.round(16 * unit) + 'px';
              extraRow.textContent = extraText;
              cList.appendChild(extraRow);
            }
            cCard.appendChild(cList);
          } else {
            var emptyC = document.createElement('p');
            emptyC.style.textAlign = 'center';
            emptyC.style.opacity = '0.78';
            emptyC.style.padding = Math.round(24 * unit) + 'px 0';
            emptyC.style.fontSize = Math.round(17 * unit) + 'px';
            emptyC.textContent = L.noCreditsEntered;
            cCard.appendChild(emptyC);
          }

          cOverlay.appendChild(cCard);
          stage.appendChild(cOverlay);
          return;
        }

        if (state.screen === 'ended') {
          syncAudio(null);
          stage.appendChild(createBgElement(null, null));
          stage.appendChild(createHud(true));

          var endWrap = document.createElement('div');
          endWrap.className = 'menu-overlay';
          endWrap.style.padding = '0 ' + Math.round(res.width * 0.07) + 'px';

          var endH = document.createElement('h2');
          endH.className = 'menu-title';
          endH.style.color = theme.textColor || '#f1f5f9';
          endH.style.fontSize = Math.round(44 * unit) + 'px';
          endH.textContent = L.endedTitle;
          endWrap.appendChild(endH);

          var endBtns = document.createElement('div');
          endBtns.className = 'menu-actions';
          endBtns.style.marginTop = Math.round(32 * unit) + 'px';

          var replayBtn = document.createElement('button');
          replayBtn.type = 'button';
          replayBtn.className = 'start-btn';
          replayBtn.textContent = L.replayBtn;
          tbApplyBoxStyle(replayBtn, theme.dialogueBorderStyle, theme.accentColor || '#f5b041', theme.accentColor || '#f5b041', 'button', true);
          replayBtn.style.color = '#070a14';
          replayBtn.style.padding = metrics.menuBtnPadY + 'px ' + metrics.menuBtnPadX + 'px';
          replayBtn.style.fontSize = metrics.menuBtnFontPx + 'px';
          replayBtn.onclick = function () {
            unlockTwAudio();
            state.audioUnlocked = true;
            state.history = [];
            state.sceneIndex = 0;
            state.activeAudioId = scenes.length > 0
              ? resolveNextSceneAudio(mainMenu.musicAssetId || null, scenes[0])
              : (mainMenu.musicAssetId || null);
            state.screen = scenes.length > 0 ? 'playing' : 'menu';
            render();
          };
          endBtns.appendChild(replayBtn);

          var backMenuBtn = document.createElement('button');
          backMenuBtn.type = 'button';
          backMenuBtn.className = 'start-btn';
          backMenuBtn.textContent = L.backToMenu;
          tbApplyBoxStyle(backMenuBtn, theme.dialogueBorderStyle, theme.borderColor || '#64748b', dlgBg, 'button', false);
          backMenuBtn.style.color = theme.textColor || '#f1f5f9';
          backMenuBtn.style.padding = metrics.menuBtnPadY + 'px ' + metrics.menuBtnPadX + 'px';
          backMenuBtn.style.fontSize = metrics.menuBtnFontPx + 'px';
          backMenuBtn.onclick = function () {
            state.history = [];
            state.sceneIndex = 0;
            state.activeAudioId = mainMenu.musicAssetId || null;
            state.screen = 'menu';
            render();
          };
          endBtns.appendChild(backMenuBtn);

          endWrap.appendChild(endBtns);
          stage.appendChild(endWrap);
          return;
        }

        // Playing scene
        var scene = scenes[state.sceneIndex];
        syncAudio(state.activeAudioId);
        stage.appendChild(createBgElement(scene.backgroundAssetId, scene.backgroundEffect));
        stage.appendChild(createHud(true));

        var charLayer = document.createElement('div');
        charLayer.className = 'char-layer';
        var chars = Array.isArray(scene.characters) ? scene.characters : [];
        var charNodes = [];
        var maxDur = 0;
        var maxBeforeDlg = 0;

        chars.forEach(function (ch) {
          var rawDur = Number(ch.durationMs);
          var dur = isFinite(rawDur) && rawDur > 0 ? rawDur : 1200;
          var startX = isFinite(Number(ch.startX)) ? Number(ch.startX) : 50;
          var startY = isFinite(Number(ch.startY)) ? Number(ch.startY) : 50;
          var endX = isFinite(Number(ch.endX)) ? Number(ch.endX) : startX;
          if (dur > maxDur) maxDur = dur;
          if (ch.timingMode === 'before-dialogue' && dur > maxBeforeDlg) maxBeforeDlg = dur;

          var node = document.createElement('div');
          node.className = 'char-node';

          var flip = 1;
          if (ch.flipMode === 'flipped') flip = -1;
          else if (ch.flipMode === 'normal') flip = 1;
          else if (endX < startX) flip = -1;

          var rawScale = Number(ch.scale);
          var scale = (isFinite(rawScale) && rawScale > 0 ? Math.min(rawScale, 500) : 100) / 100;
          var entry = ch.assetId && tbHasOwn(assets, ch.assetId) ? assets[ch.assetId] : null;
          var safeCharUrl = entry ? tbSanitizeMediaUrl(entry.url, 'image') : '';
          var appendCharSilhouette = function () {
            tbClearNode(node);
            var svgNS = 'http://www.w3.org/2000/svg';
            var svg = document.createElementNS(svgNS, 'svg');
            svg.setAttribute('width', String(Math.round(120 * unit)));
            svg.setAttribute('height', String(Math.round(180 * unit)));
            svg.setAttribute('viewBox', '0 0 80 120');
            var c = document.createElementNS(svgNS, 'circle');
            c.setAttribute('cx', '40');
            c.setAttribute('cy', '28');
            c.setAttribute('r', '16');
            c.setAttribute('fill', theme.textColor || '#f1f5f9');
            c.setAttribute('fill-opacity', '0.85');
            var p = document.createElementNS(svgNS, 'path');
            p.setAttribute('d', 'M14 114C14 82 26 60 40 60C54 60 66 82 66 114H14Z');
            p.setAttribute('fill', theme.textColor || '#f1f5f9');
            p.setAttribute('fill-opacity', '0.75');
            svg.appendChild(c);
            svg.appendChild(p);
            node.appendChild(svg);
          };
          if (safeCharUrl) {
            var img = document.createElement('img');
            img.className = 'char-sprite';
            img.src = safeCharUrl;
            img.alt = ch.name || '';
            img.style.maxHeight = metrics.spriteMaxHeightPx + 'px';
            img.onerror = appendCharSilhouette;
            if (tbNeedsCrisp(entry.pixelArt, ch.effect)) {
              img.style.imageRendering = 'pixelated';
            }
            if (tbIsEffectActive(ch.effect)) {
              tbGetProcessedUrl(ch.assetId, ch.effect, function (outUrl) {
                var safeProcessed = tbSanitizeMediaUrl(outUrl, 'image');
                if (safeProcessed && img.isConnected !== false) {
                  img.src = safeProcessed;
                }
              });
            }
            node.appendChild(img);
          } else {
            appendCharSilhouette();
          }

          node.style.left = startX + '%';
          node.style.top = startY + '%';
          node.style.transform = 'translate(-50%, -50%) scale(' + (scale * flip) + ', ' + scale + ')';
          charLayer.appendChild(node);
          charNodes.push({ ch: ch, node: node, dur: dur });
        });

        stage.appendChild(charLayer);

        var waitHint = null;
        if (maxBeforeDlg > 0) {
          waitHint = document.createElement('div');
          waitHint.className = 'wait-hint';
          waitHint.style.bottom = metrics.dialogueMarginBottom + 'px';
          waitHint.style.padding = Math.round(8 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          waitHint.style.fontSize = Math.round(16 * unit) + 'px';
          waitHint.textContent = L.waitingMotion;
          stage.appendChild(waitHint);
        }

        var dlgWrap = document.createElement('div');
        dlgWrap.className = maxBeforeDlg > 0 ? 'dialogue-wrap hidden' : 'dialogue-wrap';
        dlgWrap.style.left = metrics.dialogueMarginX + 'px';
        dlgWrap.style.right = metrics.dialogueMarginX + 'px';
        dlgWrap.style.bottom = metrics.dialogueMarginBottom + 'px';

        var dlgBox = document.createElement('div');
        dlgBox.className = 'dialogue-box';
        tbApplyBoxStyle(dlgBox, theme.dialogueBorderStyle, theme.borderColor || '#64748b', dlgBg, 'dialogue', false);
        dlgBox.style.color = theme.textColor || '#f1f5f9';
        dlgBox.style.padding = metrics.dialoguePadY + 'px ' + metrics.dialoguePadX + 'px';

        var dlgHead = document.createElement('div');
        dlgHead.className = 'dialogue-head';

        var resolvedScene = resolveSceneText(scene);

        var speakerEl = document.createElement('span');
        speakerEl.className = 'speaker';
        speakerEl.style.fontSize = metrics.speakerFontPx + 'px';
        if (resolvedScene.speakerName && resolvedScene.speakerName.trim()) {
          speakerEl.style.color = theme.accentColor || '#f5b041';
          speakerEl.textContent = resolvedScene.speakerName;
        } else {
          speakerEl.style.opacity = '0.7';
          speakerEl.textContent = scene.title || '';
        }
        dlgHead.appendChild(speakerEl);

        var headRightEl = document.createElement('div');
        headRightEl.style.display = 'flex';
        headRightEl.style.alignItems = 'center';
        headRightEl.style.gap = Math.round(12 * unit) + 'px';

        var hintEl = document.createElement('span');
        hintEl.style.fontSize = Math.round(14 * unit) + 'px';
        hintEl.style.opacity = '0.65';
        headRightEl.appendChild(hintEl);

        var counterEl = document.createElement('span');
        counterEl.className = 'counter';
        counterEl.style.fontSize = Math.round(15 * unit) + 'px';
        counterEl.textContent = (state.sceneIndex + 1) + ' / ' + scenes.length;
        headRightEl.appendChild(counterEl);

        dlgHead.appendChild(headRightEl);
        dlgBox.appendChild(dlgHead);

        var fullText = (resolvedScene.dialogueText && resolvedScene.dialogueText.trim()) || '...';
        var twCfg = resolveSceneTw(scene);
        var twState = {
          active: maxBeforeDlg === 0,
          revealed: 0,
          isTyping: false
        };

        var bodyP = document.createElement('p');
        bodyP.className = 'dialogue-text';
        bodyP.style.fontSize = metrics.dialogueFontPx + 'px';
        var textSpan = document.createElement('span');
        var cursorSpan = document.createElement('span');
        cursorSpan.className = 'tw-cursor';
        cursorSpan.style.color = theme.accentColor || '#f5b041';
        cursorSpan.textContent = '▍';
        bodyP.appendChild(textSpan);
        bodyP.appendChild(cursorSpan);
        dlgBox.appendChild(bodyP);

        var rawChoices = Array.isArray(scene.choices) ? scene.choices : [];
        var sceneChoices = [];
        for (var ci = 0; ci < rawChoices.length; ci++) {
          var chObj = rawChoices[ci];
          if (chObj && ((chObj.label && chObj.label.trim().length > 0) || chObj.targetSceneId)) {
            sceneChoices.push(chObj);
          }
        }
        var hasChoices = sceneChoices.length > 0;

        var choiceListEl = document.createElement('div');
        choiceListEl.className = 'choice-list';
        choiceListEl.style.marginTop = Math.round(14 * unit) + 'px';
        choiceListEl.style.gap = Math.round(8 * unit) + 'px';
        choiceListEl.style.display = 'none';

        for (var cj = 0; cj < sceneChoices.length; cj++) {
          (function (choiceItem, cIdx) {
            var cBtn = document.createElement('button');
            cBtn.type = 'button';
            cBtn.className = 'choice-btn';
            tbApplyBoxStyle(cBtn, theme.dialogueBorderStyle, theme.accentColor || '#f5b041', 'rgba(7, 10, 20, 0.72)', 'button', true);
            cBtn.style.color = theme.textColor || '#f1f5f9';
            cBtn.style.padding = Math.round(9 * unit) + 'px ' + Math.round(14 * unit) + 'px';
            cBtn.style.fontSize = Math.round(16 * unit) + 'px';

            var lblSpan = document.createElement('span');
            var resolvedLbl = resolveChoiceLabel(choiceItem).trim();
            lblSpan.textContent = resolvedLbl || String(cIdx + 1);
            var arrowSpan = document.createElement('span');
            arrowSpan.style.color = theme.accentColor || '#f5b041';
            arrowSpan.textContent = (typeof tbGetLangDir === 'function' && tbGetLangDir(state.activeLang) === 'rtl') ? '←' : '→';
            cBtn.appendChild(lblSpan);
            cBtn.appendChild(arrowSpan);

            cBtn.onclick = function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              unlockTwAudio();
              goToNextScene(choiceItem.targetSceneId || null, true);
            };
            choiceListEl.appendChild(cBtn);
          })(sceneChoices[cj], cj);
        }
        dlgBox.appendChild(choiceListEl);

        var nav = document.createElement('div');
        nav.className = 'dialogue-nav';
        nav.style.marginTop = Math.round(16 * unit) + 'px';
        nav.style.paddingTop = Math.round(12 * unit) + 'px';

        var navPad = Math.round(8 * unit) + 'px ' + Math.round(16 * unit) + 'px';
        var navFontPx = Math.round(15 * unit) + 'px';

        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'nav-btn';
        prevBtn.textContent = (state.history.length === 0 && state.sceneIndex === 0) ? L.backToMenu : L.prevScene;
        prevBtn.style.backgroundColor = 'transparent';
        prevBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
        prevBtn.style.color = theme.textColor || '#f1f5f9';
        prevBtn.style.padding = navPad;
        prevBtn.style.fontSize = navFontPx;
        prevBtn.onclick = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          goBackScene();
        };
        nav.appendChild(prevBtn);

        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'nav-btn';
        nextBtn.style.backgroundColor = theme.accentColor || '#f5b041';
        nextBtn.style.border = 'none';
        nextBtn.style.color = '#070a14';
        nextBtn.style.padding = navPad;
        nextBtn.style.fontSize = navFontPx;

        function syncTwUi() {
          textSpan.textContent = fullText.slice(0, twState.revealed);
          cursorSpan.style.display = twState.isTyping ? 'inline-block' : 'none';
          if (twState.isTyping) {
            hintEl.style.display = '';
            hintEl.textContent = L.clickToComplete;
            choiceListEl.style.display = 'none';
            nextBtn.style.display = '';
            nextBtn.textContent = L.completeText;
          } else if (hasChoices) {
            hintEl.style.display = 'none';
            choiceListEl.style.display = 'flex';
            nextBtn.style.display = 'none';
          } else {
            hintEl.style.display = '';
            hintEl.textContent = L.clickToContinue;
            choiceListEl.style.display = 'none';
            nextBtn.style.display = '';
            nextBtn.textContent = resolveNextIndex(null, false) === 'ended' ? L.finishStory : L.nextScene;
          }
        }

        function completeTypewriter() {
          if (state.twTimerId) {
            clearTimeout(state.twTimerId);
            state.twTimerId = 0;
          }
          twState.revealed = fullText.length;
          twState.isTyping = false;
          syncTwUi();
        }

        function stepTypewriter() {
          if (!twState.active || twState.revealed >= fullText.length) {
            twState.isTyping = false;
            syncTwUi();
            return;
          }
          var idx = twState.revealed;
          var ch = fullText.charAt(idx);
          if (ch && ch.trim().length > 0) {
            playTwSound(twCfg.sound);
          }
          twState.revealed += 1;
          twState.isTyping = twState.revealed < fullText.length;
          syncTwUi();
          if (twState.isTyping) {
            var delay = getTwDelay(fullText, idx, twCfg.speedMs);
            state.twTimerId = window.setTimeout(stepTypewriter, delay);
          }
        }

        function startTypewriter() {
          twState.active = true;
          twState.revealed = 0;
          twState.isTyping = fullText.length > 0;
          syncTwUi();
          if (twState.isTyping) {
            state.twTimerId = window.setTimeout(stepTypewriter, Math.min(35, twCfg.speedMs));
          }
        }

        function advanceOrComplete() {
          unlockTwAudio();
          if (!twState.active) return;
          if (twState.isTyping) {
            completeTypewriter();
            return;
          }
          if (hasChoices) return;
          goToNextScene(null, false);
        }

        currentAdvanceHandler = advanceOrComplete;

        dlgBox.onclick = function () {
          advanceOrComplete();
        };

        nextBtn.onclick = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          advanceOrComplete();
        };
        nav.appendChild(nextBtn);

        dlgBox.appendChild(nav);
        dlgWrap.appendChild(dlgBox);
        stage.appendChild(dlgWrap);

        if (twState.active) {
          startTypewriter();
        } else {
          syncTwUi();
        }

        if (charNodes.length > 0) {
          var startTs = performance.now();
          function tick(now) {
            var elapsed = now - startTs;
            for (var i = 0; i < charNodes.length; i++) {
              var item = charNodes[i];
              var prog = easeOutCubic(Math.min(1, elapsed / Math.max(1, item.dur)));
              var x = item.ch.startX + (item.ch.endX - item.ch.startX) * prog;
              var y = item.ch.startY + (item.ch.endY - item.ch.startY) * prog;
              item.node.style.left = x + '%';
              item.node.style.top = y + '%';
            }
            if (maxBeforeDlg > 0 && elapsed >= maxBeforeDlg && !twState.active) {
              dlgWrap.classList.remove('hidden');
              if (waitHint) waitHint.style.display = 'none';
              startTypewriter();
            }
            if (elapsed < maxDur + 80) {
              state.rafId = requestAnimationFrame(tick);
            }
          }
          state.rafId = requestAnimationFrame(tick);
        }
      }

      function tbIsInteractiveTarget(target) {
        if (!target || typeof target.closest !== 'function') return false;
        if (target.isContentEditable) return true;
        return Boolean(target.closest('button, a[href], input, select, textarea, summary, [role="button"], [role="option"], [role="listbox"], [role="menuitem"], [role="combobox"], [role="switch"], [role="tab"], [contenteditable="true"]'));
      }

      function tbIsArrowBlockedTarget(target) {
        if (!target || typeof target.closest !== 'function') return false;
        if (target.isContentEditable) return true;
        return Boolean(target.closest('input, select, textarea, [role="listbox"], [role="combobox"], [role="slider"], [contenteditable="true"]'));
      }

      window.addEventListener('keydown', function (e) {
        if (e.repeat) return;
        if (e.key === 'Escape' && (state.screen === 'engine-intro' || state.screen === 'dev-intro')) {
          e.preventDefault();
          skipActiveIntro();
          return;
        }
        if (state.screen !== 'playing') return;
        if (e.key === 'Enter' || e.key === ' ') {
          if (tbIsInteractiveTarget(e.target)) return;
          e.preventDefault();
          if (currentAdvanceHandler) currentAdvanceHandler();
        } else if (e.key === 'ArrowRight') {
          if (tbIsArrowBlockedTarget(e.target)) return;
          e.preventDefault();
          if (currentAdvanceHandler) currentAdvanceHandler();
        } else if (e.key === 'ArrowLeft') {
          if (tbIsArrowBlockedTarget(e.target)) return;
          e.preventDefault();
          goBackScene();
        }
      });

      document.addEventListener('click', function () {
        var openMenus = stage.querySelectorAll('.lang-menu.open');
        for (var i = 0; i < openMenus.length; i++) {
          openMenus[i].classList.remove('open');
        }
        var expandedTriggers = stage.querySelectorAll('.lang-trigger[aria-expanded="true"]');
        for (var j = 0; j < expandedTriggers.length; j++) {
          expandedTriggers[j].setAttribute('aria-expanded', 'false');
        }
      });

      render();
    })();`;

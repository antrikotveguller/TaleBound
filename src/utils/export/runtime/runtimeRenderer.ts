/**
 * Export runtime section 3: stage screen renderer (intro, dev-intro, menu,
 * settings, credits, scene, ended) and keyboard/document interaction handlers.
 */
export const RUNTIME_RENDERER_JS = `      var currentChoicePickerHandler = null;
      var currentRefreshSpeedHandler = null;
      var currentSyncQuickButtonsHandler = null;

      function render() {
        if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        if (state.twTimerId) {
          clearTimeout(state.twTimerId);
          state.twTimerId = 0;
        }
        if (state.autoTimerId) {
          clearTimeout(state.autoTimerId);
          state.autoTimerId = 0;
        }
        if (state.skipTimerId) {
          clearTimeout(state.skipTimerId);
          state.skipTimerId = 0;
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
        currentChoicePickerHandler = null;
        currentResumeAutoSkipHandler = null;
        currentRefreshSpeedHandler = null;
        currentSyncQuickButtonsHandler = null;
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
            logoImg.decoding = 'async';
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
          devImg.decoding = 'async';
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

          var hasSaves = tbHasAnySaves();
          var menuLogoEntry = mainMenu.logoAssetId && tbHasOwn(assets, mainMenu.logoAssetId) ? assets[mainMenu.logoAssetId] : null;
          var safeMenuLogoUrl = menuLogoEntry ? tbSanitizeMediaUrl(menuLogoEntry.url, 'image') : '';

          function tbTriggerMenuAction(action) {
            unlockTwAudio();
            if (action === 'play' || action === 'new-game') {
              tbStartNewGame();
            } else if (action === 'continue') {
              if (tbHasAnySaves()) tbContinueGame();
            } else if (action === 'load') {
              state.importError = '';
              state.pendingOverwriteSlot = null;
              state.activeModal = 'load';
              renderModalOnly();
            } else if (action === 'save') {
              if (state.screen === 'playing') {
                state.importError = '';
                state.pendingOverwriteSlot = null;
                state.activeModal = 'save';
                renderModalOnly();
              } else {
                tbShowToast(L.saveOnlyInGame || L.saveBtn);
              }
            } else if (action === 'gallery') {
              state.activeModal = 'gallery';
              renderModalOnly();
            } else if (action === 'settings') {
              state.screen = 'settings';
              render();
            } else if (action === 'about') {
              state.screen = 'credits';
              render();
            } else if (action === 'quit') {
              tbShowToast(resolvedMenu.exitButtonText || L.exitBtn || 'Exit');
            }
          }

          function tbResolveMenuElementLabel(el) {
            if (el.kind === 'custom' && el.label && String(el.label).trim()) return String(el.label).trim();
            if (el.kind === 'title') return (resolvedMenu.gameTitle || '').trim();
            if (el.kind === 'subtitle') return (resolvedMenu.gameSubtitle || '').trim();
            if (el.kind === 'play') return (resolvedMenu.startButtonText || '').trim() || L.defaultStartBtn;
            if (el.kind === 'continue') return (resolvedMenu.continueButtonText || '').trim() || L.continueBtn || 'Continue';
            if (el.kind === 'new-game') return (resolvedMenu.newGameButtonText || '').trim() || L.newGameBtn || 'New Game';
            if (el.kind === 'load') return (resolvedMenu.loadButtonText || '').trim() || L.loadBtn;
            if (el.kind === 'save') return (resolvedMenu.saveButtonText || '').trim() || L.saveBtn;
            if (el.kind === 'gallery') return (resolvedMenu.galleryButtonText || '').trim() || L.galleryBtn || 'Gallery';
            if (el.kind === 'settings') return (resolvedMenu.settingsButtonText || '').trim() || L.defaultSettingsBtn;
            if (el.kind === 'about') return (resolvedMenu.creditsButtonText || '').trim() || L.defaultCreditsBtn;
            if (el.kind === 'quit') return (resolvedMenu.exitButtonText || '').trim() || L.exitBtn || 'Exit';
            return el.label || '';
          }

          if (DATA.menuLayout && DATA.menuLayout.enabled && Array.isArray(DATA.menuLayout.elements)) {
            var customStage = document.createElement('div');
            customStage.className = 'tb-custom-menu-stage';
            customStage.setAttribute('data-custom-menu-stage', '1');

            for (var elIdx = 0; elIdx < DATA.menuLayout.elements.length; elIdx++) {
              (function (el) {
                if (!el || !el.visible) return;
                var box = tbComputeMenuElementCss(el, res.width, res.height);
                var lblText = tbResolveMenuElementLabel(el);

                if (el.kind === 'logo') {
                  if (!safeMenuLogoUrl) return;
                  var logoBox = document.createElement('div');
                  logoBox.className = 'tb-custom-menu-item';
                  logoBox.setAttribute('data-menu-item-id', el.id);
                  logoBox.style.left = box.left;
                  logoBox.style.top = box.top;
                  logoBox.style.width = box.width;
                  logoBox.style.height = box.height;
                  logoBox.style.zIndex = box.zIndex;
                  var lImg = document.createElement('img');
                  lImg.className = 'tb-menu-logo-img';
                  lImg.decoding = 'async';
                  lImg.src = safeMenuLogoUrl;
                  lImg.alt = resolvedMenu.gameTitle || '';
                  lImg.style.width = '100%';
                  lImg.style.height = '100%';
                  logoBox.appendChild(lImg);
                  customStage.appendChild(logoBox);
                  return;
                }

                if (el.kind === 'title') {
                  if (!lblText) return;
                  var tEl = document.createElement('h1');
                  tEl.className = 'tb-custom-menu-item menu-title';
                  tEl.setAttribute('data-menu-item-id', el.id);
                  tEl.style.left = box.left;
                  tEl.style.top = box.top;
                  tEl.style.width = box.width;
                  tEl.style.height = box.height;
                  tEl.style.zIndex = box.zIndex;
                  tEl.style.maxWidth = 'none';
                  tEl.style.color = theme.textColor || '#f1f5f9';
                  tEl.style.fontSize = metrics.menuTitlePx + 'px';
                  tEl.textContent = lblText;
                  customStage.appendChild(tEl);
                  return;
                }

                if (el.kind === 'subtitle') {
                  if (!lblText) return;
                  var sEl = document.createElement('p');
                  sEl.className = 'tb-custom-menu-item menu-subtitle';
                  sEl.setAttribute('data-menu-item-id', el.id);
                  sEl.style.margin = '0';
                  sEl.style.left = box.left;
                  sEl.style.top = box.top;
                  sEl.style.width = box.width;
                  sEl.style.height = box.height;
                  sEl.style.zIndex = box.zIndex;
                  sEl.style.maxWidth = 'none';
                  sEl.style.color = theme.textColor || '#f1f5f9';
                  sEl.style.fontSize = metrics.menuSubtitlePx + 'px';
                  sEl.textContent = lblText;
                  customStage.appendChild(sEl);
                  return;
                }

                var action = el.kind === 'custom' ? (el.action || 'none') : el.kind;
                var cMenuBtn = document.createElement('button');
                cMenuBtn.type = 'button';
                cMenuBtn.className = 'tb-custom-menu-item tb-menu-btn' + (el.kind === 'play' ? ' start-btn' : ' menu-secondary-btn');
                cMenuBtn.setAttribute('data-menu-item-id', el.id);
                cMenuBtn.textContent = lblText;
                tbApplyMenuButtonStyle(cMenuBtn, mainMenu, theme, el.kind === 'play');
                cMenuBtn.style.left = box.left;
                cMenuBtn.style.top = box.top;
                cMenuBtn.style.width = box.width;
                cMenuBtn.style.height = box.height;
                cMenuBtn.style.zIndex = box.zIndex;
                cMenuBtn.style.fontSize = (el.kind === 'play' ? metrics.menuBtnFontPx : Math.round(17 * unit)) + 'px';
                if (action === 'continue' && !hasSaves) {
                  cMenuBtn.disabled = true;
                }
                cMenuBtn.onclick = function () {
                  tbTriggerMenuAction(action);
                };
                customStage.appendChild(cMenuBtn);
              })(DATA.menuLayout.elements[elIdx]);
            }

            stage.appendChild(customStage);
            renderActiveOverlay(L, dlgBg, resolvedMenu);
            return;
          }

          var wrap = document.createElement('div');
          wrap.className = 'menu-overlay';
          wrap.style.padding = '0 ' + Math.round(res.width * 0.07) + 'px';

          if (safeMenuLogoUrl) {
            var classicLogo = document.createElement('img');
            classicLogo.className = 'tb-menu-logo-img';
            classicLogo.decoding = 'async';
            classicLogo.src = safeMenuLogoUrl;
            classicLogo.alt = resolvedMenu.gameTitle || '';
            classicLogo.style.maxHeight = Math.round(110 * unit) + 'px';
            classicLogo.style.marginBottom = Math.round(14 * unit) + 'px';
            wrap.appendChild(classicLogo);
          }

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
          actions.style.marginTop = Math.round(32 * unit) + 'px';
          actions.style.alignItems = tbMenuAlignItems(mainMenu.buttonAlign);

          var actionsCol = document.createElement('div');
          actionsCol.className = 'menu-actions-col';
          actionsCol.style.gap = Math.round(12 * unit) + 'px';
          actionsCol.style.minWidth = Math.round(240 * unit) + 'px';
          actionsCol.style.maxWidth = Math.round(400 * unit) + 'px';

          function appendMenuBtn(labelTxt, isPrimary, disabledFlag, clsName, onClickFn) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tb-menu-btn ' + clsName;
            btn.textContent = labelTxt;
            tbApplyMenuButtonStyle(btn, mainMenu, theme, isPrimary);
            btn.style.padding = metrics.menuBtnPadY + 'px ' + (isPrimary ? metrics.menuBtnPadX : Math.round(22 * unit)) + 'px';
            btn.style.fontSize = (isPrimary ? metrics.menuBtnFontPx : Math.round(17 * unit)) + 'px';
            if (disabledFlag) btn.disabled = true;
            btn.onclick = onClickFn;
            actionsCol.appendChild(btn);
          }

          appendMenuBtn(resolvedMenu.startButtonText || L.defaultStartBtn, true, false, 'start-btn', function () {
            tbTriggerMenuAction('play');
          });

          if (mainMenu.showContinueButton !== false) {
            appendMenuBtn((resolvedMenu.continueButtonText || '').trim() || L.continueBtn || 'Continue', false, !hasSaves, 'menu-continue-btn', function () {
              tbTriggerMenuAction('continue');
            });
          }

          if (mainMenu.showNewGameButton) {
            appendMenuBtn((resolvedMenu.newGameButtonText || '').trim() || L.newGameBtn || 'New Game', false, false, 'menu-newgame-btn', function () {
              tbTriggerMenuAction('new-game');
            });
          }

          if (mainMenu.showLoadButton !== false) {
            appendMenuBtn((resolvedMenu.loadButtonText || '').trim() || L.loadBtn, false, false, 'menu-load-btn', function () {
              tbTriggerMenuAction('load');
            });
          }

          if (mainMenu.showGalleryButton) {
            appendMenuBtn((resolvedMenu.galleryButtonText || '').trim() || L.galleryBtn || 'Gallery', false, false, 'menu-gallery-btn', function () {
              tbTriggerMenuAction('gallery');
            });
          }

          if (mainMenu.showSettingsButton !== false) {
            appendMenuBtn((resolvedMenu.settingsButtonText && resolvedMenu.settingsButtonText.trim()) || L.defaultSettingsBtn, false, false, 'menu-secondary-btn', function () {
              tbTriggerMenuAction('settings');
            });
          }

          if (mainMenu.showCreditsButton !== false) {
            appendMenuBtn((resolvedMenu.creditsButtonText && resolvedMenu.creditsButtonText.trim()) || L.defaultCreditsBtn, false, false, 'menu-secondary-btn', function () {
              tbTriggerMenuAction('about');
            });
          }

          if (mainMenu.showExitButton) {
            appendMenuBtn((resolvedMenu.exitButtonText || '').trim() || L.exitBtn || 'Exit', false, false, 'menu-exit-btn', function () {
              tbTriggerMenuAction('quit');
            });
          }

          actions.appendChild(actionsCol);
          wrap.appendChild(actions);
          stage.appendChild(wrap);
          renderActiveOverlay(L, dlgBg, resolvedMenu);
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
            tbSavePrefs();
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
            tbSavePrefs();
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
            tbStartNewGame();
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
            state.dialogueLog = [];
            state.variables = {};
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
            img.decoding = 'async';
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

        var resolvedScene = resolveSceneText(scene);
        var cleanSpeaker = (resolvedScene.speakerName && resolvedScene.speakerName.trim()) ? resolvedScene.speakerName.trim() : '';

        if (cleanSpeaker) {
          var dlgHead = document.createElement('div');
          dlgHead.className = 'dialogue-head';
          var speakerEl = document.createElement('span');
          speakerEl.className = 'speaker';
          speakerEl.style.fontSize = metrics.speakerFontPx + 'px';
          speakerEl.style.color = theme.accentColor || '#f5b041';
          speakerEl.textContent = cleanSpeaker;
          dlgHead.appendChild(speakerEl);
          dlgBox.appendChild(dlgHead);
        }

        var fullText = (resolvedScene.dialogueText && resolvedScene.dialogueText.trim()) || '...';
        var twCfg = resolveSceneTw(scene);
        var effectiveSpeedMs = tbResolveTextSpeedMs(twCfg.speedMs);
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
        var continueGlyph = document.createElement('span');
        continueGlyph.className = 'tw-continue-glyph';
        continueGlyph.setAttribute('aria-hidden', 'true');
        continueGlyph.style.color = theme.accentColor || '#f5b041';
        continueGlyph.textContent = '▾';
        continueGlyph.style.display = 'none';
        bodyP.appendChild(textSpan);
        bodyP.appendChild(cursorSpan);
        bodyP.appendChild(continueGlyph);
        dlgBox.appendChild(bodyP);

        var sceneChoices = tbFilterPlayableChoices(scene);
        var hasChoices = sceneChoices.length > 0;

        var choiceListEl = document.createElement('div');
        choiceListEl.className = 'choice-list';
        choiceListEl.style.marginTop = Math.round(14 * unit) + 'px';
        choiceListEl.style.gap = Math.round(8 * unit) + 'px';
        choiceListEl.style.display = 'none';

        for (var cj = 0; cj < sceneChoices.length; cj++) {
          (function (choiceItem) {
            var resolvedLbl = resolveChoiceLabel(choiceItem).trim();
            if (!resolvedLbl) return;
            var cBtn = document.createElement('button');
            cBtn.type = 'button';
            cBtn.className = 'choice-btn';
            tbApplyBoxStyle(cBtn, theme.dialogueBorderStyle, theme.accentColor || '#f5b041', 'rgba(7, 10, 20, 0.72)', 'button', true);
            cBtn.style.color = theme.textColor || '#f1f5f9';
            cBtn.style.padding = Math.round(9 * unit) + 'px ' + Math.round(14 * unit) + 'px';
            cBtn.style.fontSize = Math.round(16 * unit) + 'px';

            var lblSpan = document.createElement('span');
            lblSpan.textContent = resolvedLbl;
            var arrowSpan = document.createElement('span');
            arrowSpan.style.color = theme.accentColor || '#f5b041';
            arrowSpan.textContent = (typeof tbGetLangDir === 'function' && tbGetLangDir(state.activeLang) === 'rtl') ? '←' : '→';
            cBtn.appendChild(lblSpan);
            cBtn.appendChild(arrowSpan);

            cBtn.onclick = function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              unlockTwAudio();
              goToNextScene(choiceItem.targetSceneId || null, true, choiceItem, resolvedLbl);
            };
            choiceListEl.appendChild(cBtn);
          })(sceneChoices[cj]);
        }
        dlgBox.appendChild(choiceListEl);

        currentChoicePickerHandler = function (idx) {
          if (state.activeModal || !twState.active || twState.isTyping || !hasChoices) return;
          if (idx < 0 || idx >= sceneChoices.length) return;
          var chosen = sceneChoices[idx];
          var lbl = resolveChoiceLabel(chosen).trim();
          if (!lbl) return;
          unlockTwAudio();
          goToNextScene(chosen.targetSceneId || null, true, chosen, lbl);
        };

        var nav = document.createElement('div');
        nav.className = 'dialogue-nav';
        nav.style.marginTop = Math.round(14 * unit) + 'px';
        nav.style.paddingTop = Math.round(10 * unit) + 'px';

        var navPad = Math.round(7 * unit) + 'px ' + Math.round(14 * unit) + 'px';
        var navFontPx = Math.round(14 * unit) + 'px';
        var quickFontPx = Math.max(11, Math.round(13 * unit)) + 'px';
        var quickPad = Math.max(5, Math.round(6 * unit)) + 'px ' + Math.max(8, Math.round(11 * unit)) + 'px';

        var leftControls = document.createElement('div');
        leftControls.className = 'vn-quick-bar';

        var canGoBack = state.history.length > 0 || state.sceneIndex > 0;
        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'nav-btn';
        prevBtn.textContent = L.backBtn;
        prevBtn.disabled = !canGoBack;
        prevBtn.style.backgroundColor = 'transparent';
        prevBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
        prevBtn.style.color = theme.textColor || '#f1f5f9';
        prevBtn.style.padding = navPad;
        prevBtn.style.fontSize = navFontPx;
        prevBtn.onclick = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          if (!canGoBack) return;
          goBackScene();
        };
        leftControls.appendChild(prevBtn);

        function createQuickBtn(labelText, isActive, onClickFn) {
          var qBtn = document.createElement('button');
          qBtn.type = 'button';
          qBtn.className = isActive ? 'vn-action-btn active' : 'vn-action-btn';
          qBtn.textContent = labelText;
          qBtn.style.padding = quickPad;
          qBtn.style.fontSize = quickFontPx;
          qBtn.onclick = function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            onClickFn();
          };
          return qBtn;
        }

        var historyBtnEl = createQuickBtn(L.historyBtn, state.activeModal === 'history', function () {
          state.autoPlay = false;
          state.skipRead = false;
          state.activeModal = 'history';
          renderModalOnly();
        });
        leftControls.appendChild(historyBtnEl);

        var autoBtnEl = createQuickBtn(state.autoPlay ? L.autoPlayActive : L.autoPlay, state.autoPlay, function () {
          state.autoPlay = !state.autoPlay;
          if (state.autoPlay) state.skipRead = false;
          syncQuickButtons();
          if (!state.autoPlay) {
            if (state.autoTimerId) { clearTimeout(state.autoTimerId); state.autoTimerId = 0; }
            return;
          }
          if (twState.isTyping) {
            completeTypewriter();
          } else {
            scheduleAutoOrSkip();
          }
        });
        leftControls.appendChild(autoBtnEl);

        var skipBtnEl = createQuickBtn(state.skipRead ? L.skipReadActive : L.skipRead, state.skipRead, function () {
          state.skipRead = !state.skipRead;
          if (state.skipRead) state.autoPlay = false;
          syncQuickButtons();
          if (!state.skipRead && state.skipTimerId) {
            clearTimeout(state.skipTimerId);
            state.skipTimerId = 0;
          }
          scheduleAutoOrSkip();
        });
        leftControls.appendChild(skipBtnEl);

        function syncQuickButtons() {
          historyBtnEl.className = state.activeModal === 'history' ? 'vn-action-btn active' : 'vn-action-btn';
          autoBtnEl.className = state.autoPlay ? 'vn-action-btn active' : 'vn-action-btn';
          autoBtnEl.textContent = state.autoPlay ? L.autoPlayActive : L.autoPlay;
          skipBtnEl.className = state.skipRead ? 'vn-action-btn active' : 'vn-action-btn';
          skipBtnEl.textContent = state.skipRead ? L.skipReadActive : L.skipRead;
        }
        currentSyncQuickButtonsHandler = syncQuickButtons;

        nav.appendChild(leftControls);

        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'nav-btn';
        nextBtn.style.backgroundColor = theme.accentColor || '#f5b041';
        nextBtn.style.border = 'none';
        nextBtn.style.color = '#070a14';
        nextBtn.style.padding = navPad;
        nextBtn.style.fontSize = navFontPx;

        function scheduleAutoOrSkip() {
          if (state.autoTimerId) {
            clearTimeout(state.autoTimerId);
            state.autoTimerId = 0;
          }
          if (state.skipTimerId) {
            clearTimeout(state.skipTimerId);
            state.skipTimerId = 0;
          }
          if (state.screen !== 'playing' || state.activeModal || !twState.active || twState.isTyping || hasChoices) {
            return;
          }
          if (state.skipRead && state.readScenes[scene.id]) {
            state.skipTimerId = window.setTimeout(function () {
              if (state.screen === 'playing' && state.skipRead && !state.activeModal && !hasChoices) {
                goToNextScene(null, false);
              }
            }, 110);
          } else if (state.autoPlay) {
            state.autoTimerId = window.setTimeout(function () {
              if (state.screen === 'playing' && state.autoPlay && !state.activeModal && !hasChoices) {
                goToNextScene(null, false);
              }
            }, 1650);
          }
        }

        function syncTwUi() {
          textSpan.textContent = fullText.slice(0, twState.revealed);
          cursorSpan.style.display = twState.isTyping ? 'inline-block' : 'none';
          continueGlyph.style.display = (!twState.isTyping && !hasChoices && twState.active) ? 'inline-block' : 'none';
          if (twState.isTyping) {
            choiceListEl.style.display = 'none';
            nextBtn.style.display = '';
            nextBtn.textContent = L.completeText;
          } else if (hasChoices) {
            choiceListEl.style.display = 'flex';
            nextBtn.style.display = 'none';
          } else {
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
          state.currentDialogueCompleted = true;
          state.lastCompletedAt = Date.now();
          syncTwUi();
          scheduleAutoOrSkip();
        }

        function stepTypewriter() {
          if (!twState.active || twState.revealed >= fullText.length) {
            twState.isTyping = false;
            state.currentDialogueCompleted = true;
            state.lastCompletedAt = Date.now();
            syncTwUi();
            scheduleAutoOrSkip();
            return;
          }
          var idx = twState.revealed;
          var ch = fullText.charAt(idx);
          if (ch && ch.trim().length > 0) {
            playTwSound(twCfg.sound);
          }
          twState.revealed += 1;
          twState.isTyping = twState.revealed < fullText.length;
          if (!twState.isTyping) {
            state.currentDialogueCompleted = true;
            state.lastCompletedAt = Date.now();
          }
          syncTwUi();
          if (twState.isTyping) {
            var delay = getTwDelay(fullText, idx, effectiveSpeedMs);
            state.twTimerId = window.setTimeout(stepTypewriter, delay);
          } else {
            scheduleAutoOrSkip();
          }
        }

        function startTypewriter() {
          twState.active = true;
          if (state.forceCompleteAfterLoad || effectiveSpeedMs <= 0) {
            state.forceCompleteAfterLoad = false;
            twState.revealed = fullText.length;
            twState.isTyping = false;
            state.currentDialogueCompleted = true;
            syncTwUi();
            scheduleAutoOrSkip();
            return;
          }
          state.currentDialogueCompleted = false;
          twState.revealed = 0;
          twState.isTyping = fullText.length > 0;
          syncTwUi();
          if (twState.isTyping) {
            state.twTimerId = window.setTimeout(stepTypewriter, Math.min(35, effectiveSpeedMs));
          } else {
            state.currentDialogueCompleted = true;
            scheduleAutoOrSkip();
          }
        }

        function advanceOrComplete(ev) {
          if (state.activeModal) return;
          unlockTwAudio();
          var detail = ev && typeof ev.detail === 'number' ? ev.detail : 1;
          var decision = tbAdvanceGuard(twState.active, twState.isTyping, hasChoices, detail);
          if (decision === 'complete') {
            completeTypewriter();
          } else if (decision === 'advance') {
            goToNextScene(null, false);
          }
        }

        currentAdvanceHandler = advanceOrComplete;

        dlgBox.onclick = function (e) {
          advanceOrComplete(e);
        };

        nextBtn.onclick = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          advanceOrComplete(e);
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

        currentResumeAutoSkipHandler = scheduleAutoOrSkip;
        currentRefreshSpeedHandler = function () {
          effectiveSpeedMs = tbResolveTextSpeedMs(twCfg.speedMs);
        };

        if (typeof tbPreloadNextSceneAssets === 'function') {
          tbPreloadNextSceneAssets(scene);
        }

        renderActiveOverlay(L, dlgBg, resolvedMenu);
      }

      function syncToastOverlay() {
        var existingToasts = stage.querySelectorAll('.vn-toast');
        for (var i = 0; i < existingToasts.length; i++) {
          if (existingToasts[i].parentNode === stage) {
            stage.removeChild(existingToasts[i]);
          }
        }
        if (state.toastMessage) {
          var toast = document.createElement('div');
          toast.className = 'vn-toast';
          toast.style.padding = Math.round(8 * unit) + 'px ' + Math.round(16 * unit) + 'px';
          toast.style.fontSize = Math.round(14 * unit) + 'px';
          toast.textContent = state.toastMessage;
          stage.appendChild(toast);
        }
      }

      function renderModalOnly() {
        var existingBackdrops = stage.querySelectorAll('.vn-modal-backdrop');
        for (var i = 0; i < existingBackdrops.length; i++) {
          if (existingBackdrops[i].parentNode === stage) {
            stage.removeChild(existingBackdrops[i]);
          }
        }
        if (state.activeModal) {
          if (state.autoTimerId) { clearTimeout(state.autoTimerId); state.autoTimerId = 0; }
          if (state.skipTimerId) { clearTimeout(state.skipTimerId); state.skipTimerId = 0; }
        }
        if (typeof currentSyncQuickButtonsHandler === 'function') {
          currentSyncQuickButtonsHandler();
        }
        if (state.activeModal) {
          var L = getLabels();
          var dlgBg = hexToRgba(theme.dialogueBgColor, theme.dialogueOpacity);
          var resolvedMenu = resolveMenuTexts();
          renderModalBackdrop(L, dlgBg, resolvedMenu);
        } else if (state.screen === 'playing' && typeof currentResumeAutoSkipHandler === 'function') {
          currentResumeAutoSkipHandler();
        }
      }

      function renderActiveOverlay(L, dlgBg, resolvedMenu) {
        syncToastOverlay();
        if (!state.activeModal) return;
        renderModalBackdrop(L, dlgBg, resolvedMenu);
      }

      function renderModalBackdrop(L, dlgBg, resolvedMenu) {
        if (!state.activeModal) return;

        var backdrop = document.createElement('div');
        backdrop.className = 'vn-modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.onclick = function (ev) {
          if (ev && ev.target === backdrop) {
            state.pendingOverwriteSlot = null;
            state.pendingImportData = null;
            state.activeModal = null;
            renderModalOnly();
          }
        };

        var card = document.createElement('div');
        card.className = 'vn-modal-card';
        tbApplyBoxStyle(card, theme.dialogueBorderStyle, theme.borderColor || '#64748b', dlgBg, 'card', false);
        card.style.color = theme.textColor || '#f1f5f9';
        card.style.padding = Math.round(22 * unit) + 'px ' + Math.round(26 * unit) + 'px';
        card.onclick = function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
        };

        var head = document.createElement('div');
        head.className = 'panel-head';
        head.style.paddingBottom = Math.round(12 * unit) + 'px';
        head.style.marginBottom = Math.round(14 * unit) + 'px';

        var titleEl = document.createElement('h2');
        titleEl.style.margin = '0';
        titleEl.style.color = theme.accentColor || '#f5b041';
        titleEl.style.fontSize = Math.round(24 * unit) + 'px';

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'nav-btn';
        closeBtn.style.backgroundColor = 'transparent';
        closeBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
        closeBtn.style.color = theme.textColor || '#f1f5f9';
        closeBtn.style.padding = Math.round(6 * unit) + 'px ' + Math.round(12 * unit) + 'px';
        closeBtn.style.fontSize = Math.round(14 * unit) + 'px';
        closeBtn.textContent = L.closeBtn || L.resumeBtn;
        closeBtn.onclick = function () {
          state.pendingOverwriteSlot = null;
          state.pendingImportData = null;
          state.activeModal = null;
          renderModalOnly();
        };

        head.appendChild(titleEl);
        head.appendChild(closeBtn);
        card.appendChild(head);

        var body = document.createElement('div');
        body.className = 'vn-modal-body';

        if (state.activeModal === 'menu') {
          titleEl.textContent = L.systemMenuTitle;
          var menuItems = [
            { label: L.resumeBtn, accent: true, fn: function () { state.activeModal = null; renderModalOnly(); } },
            { label: L.saveBtn, accent: false, fn: function () { state.activeModal = 'save'; renderModalOnly(); } },
            { label: L.loadBtn, accent: false, fn: function () { state.activeModal = 'load'; renderModalOnly(); } },
            { label: L.historyBtn, accent: false, fn: function () { state.activeModal = 'history'; renderModalOnly(); } },
            { label: (resolvedMenu.settingsButtonText && resolvedMenu.settingsButtonText.trim()) || L.settingsTitle, accent: false, fn: function () { state.activeModal = 'settings'; renderModalOnly(); } },
            { label: L.restartBtn, accent: false, fn: function () { tbStartNewGame(); } },
            { label: L.backToMenu, accent: false, fn: function () {
              state.history = [];
              state.dialogueLog = [];
              state.variables = {};
              state.sceneIndex = 0;
              state.activeModal = null;
              state.autoPlay = false;
              state.skipRead = false;
              state.activeAudioId = mainMenu.musicAssetId || null;
              state.screen = 'menu';
              render();
            } }
          ];
          for (var mi = 0; mi < menuItems.length; mi++) {
            (function (item) {
              var mBtn = document.createElement('button');
              mBtn.type = 'button';
              mBtn.className = 'nav-btn';
              mBtn.textContent = item.label;
              mBtn.style.padding = Math.round(10 * unit) + 'px ' + Math.round(16 * unit) + 'px';
              mBtn.style.fontSize = Math.round(16 * unit) + 'px';
              if (item.accent) {
                mBtn.style.backgroundColor = theme.accentColor || '#f5b041';
                mBtn.style.border = 'none';
                mBtn.style.color = '#070a14';
              } else {
                mBtn.style.backgroundColor = 'rgba(0,0,0,0.28)';
                mBtn.style.border = '1px solid ' + (theme.borderColor || '#64748b');
                mBtn.style.color = theme.textColor || '#f1f5f9';
              }
              mBtn.onclick = item.fn;
              body.appendChild(mBtn);
            })(menuItems[mi]);
          }
        } else if (state.activeModal === 'history') {
          titleEl.textContent = L.historyTitle;
          var curSc = scenes[state.sceneIndex];
          var entries = state.dialogueLog.slice();
          if (curSc) {
            var curRes = resolveSceneText(curSc);
            var curTxt = (curRes.dialogueText && curRes.dialogueText.trim()) || '';
            if (curTxt) {
              var lastEntry = entries[entries.length - 1];
              if (!lastEntry || lastEntry.sceneId !== curSc.id || lastEntry.text !== curTxt) {
                entries.push({
                  id: 'current_' + curSc.id,
                  sceneId: curSc.id,
                  speaker: (curRes.speakerName && curRes.speakerName.trim()) || '',
                  text: curTxt
                });
              }
            }
          }
          if (entries.length === 0) {
            var emptyH = document.createElement('p');
            emptyH.style.opacity = '0.75';
            emptyH.style.fontSize = Math.round(15 * unit) + 'px';
            emptyH.textContent = L.historyEmpty;
            body.appendChild(emptyH);
          } else {
            for (var hi = entries.length - 1; hi >= 0; hi--) {
              var he = entries[hi];
              var row = document.createElement('div');
              row.className = 'vn-history-entry';
              var spLbl = document.createElement('div');
              spLbl.style.fontWeight = '700';
              spLbl.style.fontSize = Math.round(13 * unit) + 'px';
              spLbl.style.color = theme.accentColor || '#f5b041';
              spLbl.textContent = he.speaker || L.narratorLabel;
              row.appendChild(spLbl);

              var txtDiv = document.createElement('div');
              txtDiv.style.fontSize = Math.round(15 * unit) + 'px';
              txtDiv.style.marginTop = '4px';
              txtDiv.style.lineHeight = '1.45';
              txtDiv.textContent = he.text;
              row.appendChild(txtDiv);

              if (he.choiceTaken) {
                var chDiv = document.createElement('div');
                chDiv.style.marginTop = '5px';
                chDiv.style.fontSize = Math.round(12 * unit) + 'px';
                chDiv.style.opacity = '0.85';
                chDiv.textContent = (L.choiceSelectedTag || 'Choice') + ': ' + he.choiceTaken;
                row.appendChild(chDiv);
              }
              body.appendChild(row);
            }
          }
        } else if (state.activeModal === 'gallery') {
          titleEl.textContent = L.galleryTitle || L.galleryBtn || 'Gallery';
          var gItems = Array.isArray(DATA.galleryAssets) ? DATA.galleryAssets : [];
          var safeGallery = [];
          for (var gi = 0; gi < gItems.length; gi++) {
            var ga = gItems[gi];
            if (!ga || !ga.id || !tbHasOwn(assets, ga.id)) continue;
            var gUrl = tbSanitizeMediaUrl(assets[ga.id].url, 'image');
            if (!gUrl) continue;
            safeGallery.push({ id: ga.id, label: ga.label || ga.id, url: gUrl });
          }
          if (safeGallery.length === 0) {
            var emptyG = document.createElement('p');
            emptyG.style.opacity = '0.75';
            emptyG.style.textAlign = 'center';
            emptyG.style.fontSize = Math.round(15 * unit) + 'px';
            emptyG.textContent = L.galleryEmpty || 'No images in gallery.';
            body.appendChild(emptyG);
          } else {
            var gGrid = document.createElement('div');
            gGrid.className = 'vn-gallery-grid';
            for (var gj = 0; gj < safeGallery.length; gj++) {
              var gFig = document.createElement('figure');
              gFig.className = 'vn-gallery-item';
              var gImg = document.createElement('img');
              gImg.className = 'vn-gallery-img';
              gImg.decoding = 'async';
              gImg.src = safeGallery[gj].url;
              gImg.alt = safeGallery[gj].label;
              var gCap = document.createElement('figcaption');
              gCap.className = 'vn-gallery-cap';
              gCap.textContent = safeGallery[gj].label;
              gFig.appendChild(gImg);
              gFig.appendChild(gCap);
              gGrid.appendChild(gFig);
            }
            body.appendChild(gGrid);
          }
        } else if (state.activeModal === 'save' || state.activeModal === 'load') {
          var isSaveMode = state.activeModal === 'save';
          titleEl.textContent = isSaveMode ? L.saveBtn : L.loadBtn;

          var toolbar = document.createElement('div');
          toolbar.className = 'vn-save-toolbar';
          if (isSaveMode) {
            var nameInput = document.createElement('input');
            nameInput.type = 'text';
            nameInput.maxLength = 80;
            nameInput.className = 'vn-save-name-input';
            nameInput.placeholder = L.saveNamePlaceholder || 'Save name (optional)';
            nameInput.value = state.draftSaveName || '';
            nameInput.oninput = function () {
              state.draftSaveName = nameInput.value;
            };
            toolbar.appendChild(nameInput);
          } else {
            var noteInline = document.createElement('span');
            noteInline.className = 'vn-storage-note';
            noteInline.textContent = L.storageNotice || '';
            toolbar.appendChild(noteInline);
          }

          var fileInput = document.createElement('input');
          fileInput.type = 'file';
          fileInput.accept = '.json,application/json';
          fileInput.style.display = 'none';
          fileInput.onchange = function () {
            var f = fileInput.files && fileInput.files[0];
            if (f && typeof f.text === 'function') {
              f.text().then(function (txt) {
                tbImportSaveText(txt);
              }).catch(function () {
                state.importError = L.importErrorInvalid || 'Invalid save file.';
                renderModalOnly();
              });
            }
            fileInput.value = '';
          };
          toolbar.appendChild(fileInput);

          var importBtn = document.createElement('button');
          importBtn.type = 'button';
          importBtn.className = 'vn-action-btn';
          importBtn.setAttribute('data-import-save-btn', '1');
          importBtn.style.padding = Math.round(6 * unit) + 'px ' + Math.round(12 * unit) + 'px';
          importBtn.style.fontSize = Math.round(12 * unit) + 'px';
          importBtn.textContent = L.importSaveBtn || 'Import JSON';
          importBtn.onclick = function () {
            fileInput.click();
          };
          toolbar.appendChild(importBtn);
          body.appendChild(toolbar);

          if (isSaveMode && L.storageNotice) {
            var storageP = document.createElement('p');
            storageP.className = 'vn-storage-note';
            storageP.textContent = L.storageNotice;
            body.appendChild(storageP);
          }

          if (state.importError) {
            var errDiv = document.createElement('div');
            errDiv.className = 'vn-import-error';
            errDiv.setAttribute('role', 'alert');
            errDiv.textContent = state.importError;
            body.appendChild(errDiv);
          }

          if (state.pendingOverwriteSlot !== null) {
            var owBar = document.createElement('div');
            owBar.className = 'vn-overwrite-bar';
            owBar.setAttribute('role', 'alertdialog');
            var owText = document.createElement('div');
            owText.style.fontSize = Math.round(13 * unit) + 'px';
            owText.textContent = (L.overwriteTitle || 'Overwrite') + ': ' + String(L.overwriteConfirmText || 'Overwrite slot {slot}?').replace('{slot}', String(state.pendingOverwriteSlot));
            owBar.appendChild(owText);

            var owBtns = document.createElement('div');
            owBtns.className = 'vn-quick-bar';
            if (state.pendingImportData) {
              var slotSelect = document.createElement('select');
              slotSelect.className = 'vn-overwrite-slot-select';
              slotSelect.setAttribute('data-overwrite-slot-select', '1');
              slotSelect.style.padding = Math.round(5 * unit) + 'px ' + Math.round(8 * unit) + 'px';
              slotSelect.style.fontSize = Math.round(12 * unit) + 'px';
              slotSelect.style.borderRadius = '6px';
              slotSelect.style.border = '1px solid rgba(255,255,255,0.25)';
              slotSelect.style.backgroundColor = 'rgba(0,0,0,0.45)';
              slotSelect.style.color = theme.textColor || '#f1f5f9';
              for (var os = 1; os <= VN_SAVE_SLOTS; os++) {
                var opt = document.createElement('option');
                opt.value = String(os);
                opt.textContent = String(L.slotLabel || 'Slot {slot}').replace('{slot}', String(os));
                if (os === state.pendingOverwriteSlot) opt.selected = true;
                slotSelect.appendChild(opt);
              }
              slotSelect.onchange = function () {
                state.pendingOverwriteSlot = Math.max(1, Math.min(VN_SAVE_SLOTS, Number(slotSelect.value) || 1));
                owText.textContent = (L.overwriteTitle || 'Overwrite') + ': ' + String(L.overwriteConfirmText || 'Overwrite slot {slot}?').replace('{slot}', String(state.pendingOverwriteSlot));
              };
              owBtns.appendChild(slotSelect);
            }
            var owConfirm = document.createElement('button');
            owConfirm.type = 'button';
            owConfirm.className = 'nav-btn';
            owConfirm.setAttribute('data-overwrite-confirm', '1');
            owConfirm.style.backgroundColor = theme.accentColor || '#f5b041';
            owConfirm.style.border = 'none';
            owConfirm.style.color = '#070a14';
            owConfirm.style.padding = Math.round(5 * unit) + 'px ' + Math.round(12 * unit) + 'px';
            owConfirm.style.fontSize = Math.round(12 * unit) + 'px';
            owConfirm.textContent = L.confirmBtn || 'Confirm';
            owConfirm.onclick = function () {
              if (state.pendingImportData) {
                tbConfirmImportOverwrite(state.pendingOverwriteSlot);
              } else {
                tbSaveToSlot(state.pendingOverwriteSlot, state.draftSaveName);
              }
            };
            var owCancel = document.createElement('button');
            owCancel.type = 'button';
            owCancel.className = 'vn-action-btn';
            owCancel.style.padding = Math.round(5 * unit) + 'px ' + Math.round(12 * unit) + 'px';
            owCancel.style.fontSize = Math.round(12 * unit) + 'px';
            owCancel.textContent = L.cancelBtn || 'Cancel';
            owCancel.onclick = function () {
              state.pendingOverwriteSlot = null;
              state.pendingImportData = null;
              renderModalOnly();
            };
            owBtns.appendChild(owConfirm);
            owBtns.appendChild(owCancel);
            owBar.appendChild(owBtns);
            body.appendChild(owBar);
          }

          var grid = document.createElement('div');
          grid.className = 'vn-slot-grid';
          var slotMap = tbLoadSaveSlots();

          function appendSlotCard(slotIdx, isAutoCard) {
            var slotData = slotMap[slotIdx];
            var sCard = document.createElement('div');
            sCard.className = isAutoCard ? 'vn-slot-card vn-auto-slot-card' : 'vn-slot-card';
            sCard.setAttribute('data-save-slot', String(slotIdx));

            var sHead = document.createElement('div');
            sHead.className = 'panel-row-flex';
            var sTitle = document.createElement('div');
            sTitle.style.fontWeight = '700';
            sTitle.style.fontSize = Math.round(14 * unit) + 'px';
            sTitle.style.color = theme.accentColor || '#f5b041';
            sTitle.textContent = isAutoCard
              ? (L.autoSaveLabel || 'Auto-Save')
              : String(L.slotLabel || 'Slot {slot}').replace('{slot}', String(slotIdx));
            sHead.appendChild(sTitle);
            if (slotData && slotData.savedAt) {
              var sTime = document.createElement('span');
              sTime.style.fontSize = '11px';
              sTime.style.opacity = '0.7';
              sTime.textContent = new Date(slotData.savedAt).toLocaleString();
              sHead.appendChild(sTime);
            }
            sCard.appendChild(sHead);

            if (slotData && slotData.saveName) {
              var sName = document.createElement('div');
              sName.style.fontSize = '12px';
              sName.style.fontWeight = '600';
              sName.textContent = slotData.saveName;
              sCard.appendChild(sName);
            }

            var sDesc = document.createElement('div');
            sDesc.style.fontSize = Math.round(13 * unit) + 'px';
            sDesc.style.opacity = slotData ? '0.92' : '0.55';
            sDesc.textContent = slotData ? ((slotData.speaker ? slotData.speaker + ': ' : '') + (slotData.excerpt || '...')) : L.emptySlot;
            sCard.appendChild(sDesc);

            if (slotData && slotData.characterSummary) {
              var sChars = document.createElement('div');
              sChars.style.fontSize = '11px';
              sChars.style.opacity = '0.65';
              sChars.textContent = slotData.characterSummary;
              sCard.appendChild(sChars);
            }

            var sBtns = document.createElement('div');
            sBtns.className = 'vn-quick-bar';
            var actBtn = document.createElement('button');
            actBtn.type = 'button';
            actBtn.className = 'vn-action-btn';
            actBtn.style.padding = Math.round(6 * unit) + 'px ' + Math.round(12 * unit) + 'px';
            actBtn.style.fontSize = Math.round(13 * unit) + 'px';
            var showSaveAct = isSaveMode && !isAutoCard;
            actBtn.textContent = showSaveAct ? L.saveBtn : L.loadBtn;
            actBtn.disabled = !showSaveAct && !slotData;
            actBtn.onclick = function () {
              if (showSaveAct) {
                if (slotData) {
                  state.pendingOverwriteSlot = slotIdx;
                  renderModalOnly();
                } else {
                  tbSaveToSlot(slotIdx, state.draftSaveName);
                }
              } else {
                tbLoadFromSlot(slotIdx);
              }
            };
            sBtns.appendChild(actBtn);

            if (slotData) {
              var expBtn = document.createElement('button');
              expBtn.type = 'button';
              expBtn.className = 'vn-action-btn';
              expBtn.setAttribute('data-export-slot', String(slotIdx));
              expBtn.style.padding = Math.round(6 * unit) + 'px ' + Math.round(10 * unit) + 'px';
              expBtn.style.fontSize = Math.round(12 * unit) + 'px';
              expBtn.textContent = L.exportSaveBtn || 'JSON';
              expBtn.onclick = function () {
                tbExportSaveSlot(slotIdx);
              };
              sBtns.appendChild(expBtn);

              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'vn-action-btn';
              delBtn.style.padding = Math.round(6 * unit) + 'px ' + Math.round(10 * unit) + 'px';
              delBtn.style.fontSize = Math.round(12 * unit) + 'px';
              delBtn.textContent = L.deleteSlot;
              delBtn.onclick = function () {
                tbDeleteSaveSlot(slotIdx);
              };
              sBtns.appendChild(delBtn);
            }

            sCard.appendChild(sBtns);
            grid.appendChild(sCard);
          }

          if (slotMap[VN_AUTO_SAVE_SLOT]) {
            appendSlotCard(VN_AUTO_SAVE_SLOT, true);
          }
          for (var sNum = 1; sNum <= VN_SAVE_SLOTS; sNum++) {
            appendSlotCard(sNum, false);
          }
          body.appendChild(grid);
        } else if (state.activeModal === 'settings') {
          titleEl.textContent = L.settingsTitle;
          var speedRow = document.createElement('div');
          speedRow.className = 'panel-row panel-row-flex';
          speedRow.style.padding = Math.round(10 * unit) + 'px ' + Math.round(14 * unit) + 'px';
          var speedLbl = document.createElement('span');
          speedLbl.style.fontWeight = '600';
          speedLbl.style.fontSize = Math.round(15 * unit) + 'px';
          speedLbl.textContent = L.textSpeedLabel;
          speedRow.appendChild(speedLbl);

          var speedGrp = document.createElement('div');
          speedGrp.className = 'vn-speed-group';
          var presets = [
            { id: 'scene', label: L.speedScene },
            { id: 'slow', label: L.speedSlow },
            { id: 'medium', label: L.speedMedium },
            { id: 'fast', label: L.speedFast },
            { id: 'instant', label: L.speedInstant }
          ];
          for (var sp = 0; sp < presets.length; sp++) {
            (function (p) {
              var spBtn = document.createElement('button');
              spBtn.type = 'button';
              spBtn.className = 'vn-speed-btn';
              spBtn.textContent = p.label;
              spBtn.style.padding = Math.round(6 * unit) + 'px ' + Math.round(10 * unit) + 'px';
              spBtn.style.fontSize = Math.round(13 * unit) + 'px';
              if (state.textSpeedPreset === p.id) {
                spBtn.style.backgroundColor = theme.accentColor || '#f5b041';
                spBtn.style.color = '#070a14';
                spBtn.style.borderColor = theme.accentColor || '#f5b041';
              }
              spBtn.onclick = function () {
                state.textSpeedPreset = p.id;
                tbSavePrefs();
                if (typeof currentRefreshSpeedHandler === 'function') {
                  currentRefreshSpeedHandler();
                }
                renderModalOnly();
              };
              speedGrp.appendChild(spBtn);
            })(presets[sp]);
          }
          speedRow.appendChild(speedGrp);
          body.appendChild(speedRow);

          var inVolRow = document.createElement('div');
          inVolRow.className = 'panel-row';
          inVolRow.style.padding = Math.round(10 * unit) + 'px ' + Math.round(14 * unit) + 'px';
          var inVolLbl = document.createElement('div');
          inVolLbl.style.fontWeight = '600';
          inVolLbl.style.fontSize = Math.round(15 * unit) + 'px';
          inVolLbl.textContent = L.volumeLabel + ': ' + (state.muted ? 0 : state.volumePct) + '%';
          inVolRow.appendChild(inVolLbl);
          var inVolRange = document.createElement('input');
          inVolRange.type = 'range';
          inVolRange.min = '0';
          inVolRange.max = '100';
          inVolRange.value = String(state.muted ? 0 : state.volumePct);
          inVolRange.className = 'volume-range';
          inVolRange.oninput = function () {
            var val = Math.max(0, Math.min(100, Math.round(Number(inVolRange.value) || 0)));
            state.volumePct = val;
            state.muted = val === 0;
            bgm.volume = val / 100;
            bgm.muted = state.muted;
            inVolLbl.textContent = L.volumeLabel + ': ' + (state.muted ? 0 : state.volumePct) + '%';
            tbSavePrefs();
          };
          inVolRow.appendChild(inVolRange);
          body.appendChild(inVolRow);
        }

        card.appendChild(body);
        backdrop.appendChild(card);
        stage.appendChild(backdrop);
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
        if (e.key === 'Escape') {
          if (state.activeModal) {
            e.preventDefault();
            state.pendingOverwriteSlot = null;
            state.pendingImportData = null;
            state.activeModal = null;
            renderModalOnly();
            return;
          }
          if (state.screen === 'playing') {
            e.preventDefault();
            state.autoPlay = false;
            state.skipRead = false;
            state.activeModal = 'menu';
            renderModalOnly();
            return;
          }
        }
        if (state.screen !== 'playing') return;
        if (tbIsArrowBlockedTarget(e.target)) return;

        var lower = typeof e.key === 'string' ? e.key.toLowerCase() : '';
        if (lower === 'm') {
          e.preventDefault();
          state.autoPlay = false;
          state.skipRead = false;
          state.activeModal = state.activeModal === 'menu' ? null : 'menu';
          renderModalOnly();
          return;
        }
        if (lower === 'h') {
          e.preventDefault();
          state.autoPlay = false;
          state.skipRead = false;
          state.activeModal = state.activeModal === 'history' ? null : 'history';
          renderModalOnly();
          return;
        }
        if (lower === 'a' && !state.activeModal) {
          e.preventDefault();
          state.autoPlay = !state.autoPlay;
          if (state.autoPlay) state.skipRead = false;
          if (typeof currentSyncQuickButtonsHandler === 'function') {
            currentSyncQuickButtonsHandler();
          }
          if (state.autoPlay && typeof currentResumeAutoSkipHandler === 'function') {
            currentResumeAutoSkipHandler();
          } else if (!state.autoPlay && state.autoTimerId) {
            clearTimeout(state.autoTimerId);
            state.autoTimerId = 0;
          }
          return;
        }
        if (state.activeModal) return;

        if (/^[1-9]$/.test(e.key) && currentChoicePickerHandler) {
          e.preventDefault();
          currentChoicePickerHandler(Number(e.key) - 1);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          if (tbIsInteractiveTarget(e.target)) return;
          e.preventDefault();
          if (currentAdvanceHandler) currentAdvanceHandler({ detail: 1 });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (currentAdvanceHandler) currentAdvanceHandler({ detail: 1 });
        } else if (e.key === 'ArrowLeft') {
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

      tbRecoverSavesFromIdb();
      render();
    })();`;

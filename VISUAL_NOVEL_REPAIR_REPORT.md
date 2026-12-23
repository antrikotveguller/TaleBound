# VISUAL NOVEL REPAIR REPORT

**Project:** TaleBound Visual Novel Studio & Export Runtime  
**Companion Audit:** `VISUAL_NOVEL_ROOT_CAUSE_REPORT.md`  
**Scope:** End-to-end repairs across branching schema/editor actions, standalone HTML/ZIP export runtime, in-app React Game Player (`GamePlayerModal`), scene preview, 7-language localization (`tr`, `az`, `en`, `es`, `fr`, `ru`, `ja`), and automated/browser verification.

---

## 1. Root Causes Resolved (Source-Level Fixes — Zero CSS Hiding)

| Issue | Root Cause Found | Source-Level Fix Applied |
| :--- | :--- | :--- |
| **A. Dialogue / Scene Counter (`"1 / 6"`, `"Sahne X / Y"`)** | Player-facing counters rendered directly in `runtimeRenderer.ts`, `PlayerSceneView.tsx`, and `PlayerTopBar.tsx`. | Removed `.counter` DOM creation and CSS styling from the export runtime and removed both React player counter elements. Marked deprecated i18n keys (`player.sceneLabel`) cleanly in `coverageAudit.ts`. |
| **B. Ghost `"1"` Choice Button After `"Metni Tamamla"`** | (1) `+ Alt Sahne` (`useSceneActions.ts`) silently pushed blank-label `SceneChoice` items with a non-null `targetSceneId`. (2) Both runtimes accepted empty-label choices and rendered `String(cIdx + 1)` -> **`"1"`** on typewriter completion. (3) `SceneBranchingPanel.tsx` had a stale-closure overwrite in `createChildFromChoice`. | Fixed `useSceneActions.ts` to link linearly via `nextSceneId` instead of creating blank-label choices, fixed `SceneBranchingPanel.tsx` stale-closure linking, added `unlabelledChoices` validation in `projectValidation.ts`, added `filterPlayableChoices()` to ignore blank/unmet-condition choices, and completely deleted numeric `String(cIdx + 1)` fallback labels from both runtimes. |
| **C. `"Ana Menüye Dön"` Inside Dialogue Box** | Dialogue footer back button mutated into `backToMenu` at `history.length === 0 && sceneIndex === 0`. | Replaced with a standard `Geri` (`Back`) button that is cleanly disabled at the first scene. Moved `"Ana Menüye Dön"` exclusively into the dedicated System Menu overlay (`Menü`). |
| **D. `scene.title` Speaker Leak & Verbose Click Hints** | Empty `speakerName` fell back to internal editor `scene.title`, and verbose helper captions (`"Tamamlamak için tıklayın"`, `"İlerlemek için tıklayın"`) sat in the dialogue header. | Removed `scene.title` speaker fallback during narration in export runtime, React player, and `ScenePreviewStage.tsx`. Removed verbose helper text captions and replaced them with a subtle animated `▾` continue chevron shown only when `!isTyping && !hasChoices`. |
| **E. Accidental Double-Click / Rapid-Tap Skipping** | Zero debounce/cooldown between completing typewriter text and advancing to the next scene, no `event.detail > 1` guard, and no `touch-action: manipulation`. | Added a `180ms` post-completion input guard, `event.detail > 1` suppression, and `touch-action: manipulation` on interactive dialogue controls in both runtimes. |
| **F. `effects` vs `variableEffects` Mismatch (Caught During Testing)** | `GamePlayerModal.tsx` and test fixtures referenced `choice.effects` instead of canonical `choice.variableEffects`, and `scene.variableEffects` was not applied on scene entry in the React player. | Standardized on canonical `variableEffects` across `src/types/project.ts`, `GamePlayerModal.tsx`, `exportRuntimeBrowser.test.ts`, and `GamePlayerModal.test.tsx`. Applied `scenes[0].variableEffects` on game start and `nextScene.variableEffects` on scene advance in `GamePlayerModal.tsx`. |

---

## 2. Visual Novel Engine Features Added

Both the **standalone HTML/ZIP export runtime** and the **in-app React Game Player** now share the same core VN interaction architecture:

- **Story Variables, Choice Effects & Conditions**: Supports `variableEffects` (`set`, `add`, `toggle`, `clear`) on `SceneItem` and `SceneChoice`, plus `condition` (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `truthy`) on `SceneChoice`.
- **State Rollback (`Geri`)**: Back navigation restores prior scene index/ID, variables, and dialogue log cleanly without corrupting branch state.
- **Dialogue History / Backlog (`Geçmiş`, key `H`)**: Scrollable route log recording speaker names, spoken lines, and selected choices.
- **Auto-Play Mode (`Otomatik`, key `A`)**: Automatically advances after typewriter completion using speed-aware hold delays and pauses cleanly at choice nodes.
- **Skip-Read Mode (`Atla`)**: Fast-forwards previously seen scenes (persisted per game under `talebound_vn_read_<gameKey>`) and stops automatically on unread lines or choices.
- **Live Text Speed Control**: Player-selectable presets (`Sahne` / `Yavaş` / `Orta` / `Hızlı` / `Anlık`), persisted under `talebound_vn_prefs_<gameKey>`.
- **6-Slot Save / Load System**: Saves/restores scene position, active audio, navigation history, dialogue log, and story variables under `talebound_vn_saves_<gameKey>`.
- **System Menu Overlay (`Menü`, key `M` / `Esc`)**: Unified pause/menu overlay containing Resume, History, Save/Load slots, Text Speed settings, and Return to Main Menu.
- **Origin & Security Isolation**: All VN `localStorage` keys use the `talebound_vn_` prefix wrapped in `try/catch` for GitHub Pages `/TaleBound/` origin isolation. Exported HTML retains strict SHA-256 CSP hashes with zero `'unsafe-inline'`, zero `'unsafe-eval'`, and zero `innerHTML`.

---

## 3. Files Created & Modified

### Created
- `VISUAL_NOVEL_ROOT_CAUSE_REPORT.md` — Pre-repair root-cause audit report.
- `VISUAL_NOVEL_REPAIR_REPORT.md` — This repair & verification summary.
- `src/utils/vnPlayerEngine.ts` — Pure shared VN engine helpers (playable choice filtering, variable conditions/effects, rollback/backlog helpers).
- `src/utils/vnPlayerEngine.node.ts` — Standalone `node:test` unit suite for pure engine logic.
- `src/utils/vnPlayerEngine.test.ts` — Vitest unit suite for pure engine logic.
- `src/components/player/PlayerVnModals.tsx` — System Menu, History/Backlog, Settings, and 6-slot Save/Load overlays for the React player.
- `src/components/GamePlayerModal.test.tsx` — Integration tests covering intro rendering, dialogue controls, Bugs A/B/C, variable branching, history, and save/load.

### Modified
- **Schema, Validation & Editor**: `src/types/project.ts`, `src/utils/projectValidation.ts`, `src/hooks/project/useSceneActions.ts`, `src/components/steps/StepSceneEditor.tsx`, `src/components/steps/scene/SceneBranchingPanel.tsx`, `src/components/steps/scene/SceneFlowPanel.tsx`
- **Standalone Export Runtime**: `src/utils/export/htmlBuilder.ts`, `src/utils/export/exportStyles.ts`, `src/utils/export/runtimeLabels.ts`, `src/utils/export/runtime/runtimeMediaAndRouting.ts`, `src/utils/export/runtime/runtimeRenderer.ts`
- **In-App React Player & Preview**: `src/components/GamePlayerModal.tsx`, `src/components/ScenePreviewStage.tsx`, `src/components/player/PlayerTopBar.tsx`, `src/components/player/PlayerMainMenu.tsx`, `src/components/player/PlayerSceneView.tsx`
- **Localization (7-Language Parity & Audit)**: `src/i18n/tr.ts`, `src/i18n/az.ts`, `src/i18n/en.ts`, `src/i18n/es.ts`, `src/i18n/fr.ts`, `src/i18n/ru.ts`, `src/i18n/ja.ts`, `src/i18n/coverageAudit.ts`, `src/i18n/azLocalization.test.tsx`
- **Export Runtime Tests**: `src/utils/exportRuntimeBrowser.test.ts`

---

## 4. Verification Summary

- **Pure Engine Unit Tests (`node:test`)**: `npx --yes tsx --test src/utils/vnPlayerEngine.node.ts` — **4/4 passed**.
- **Full Vitest Suite**: `npm test` — **25/25 test files passed (185/185 tests)**, including 7-language parity, Azerbaijani localization audit, security hardening, Service Worker isolation, React `GamePlayerModal`, and standalone export runtime (`exportRuntimeBrowser.test.ts` in JSDOM: XSS escaping, SHA-256 CSP, broken media fallbacks, Bugs A/B/C, `<180ms` anti-skip guard, variable branching, Back rollback, backlog, Save/Load across fresh JSDOM session, and embedded PNG intro logo).
- **Type Check & Production Build**: `npx tsc --noEmit`, `compile_applet`, and `lint_applet` — **passed cleanly** (final co-run executed right after generating this report).
- **Live Chromium Verification (`playwright-cli`, `http://localhost:3000`, 0 console errors / 0 warnings)**:
  - Verified desktop (`1440x900`) and mobile (`390x844`) layouts across Studio, engine intro (real pixel-art **TaleBound** logo rendered centered on dark gradient), active typewriter, completed dialogue (no counter, no `scene.title` leak, no helper caption, subtle `▾` chevron, no `"Ana Menüye Dön"` in dialogue footer), History overlay, System Menu, and 6-slot Save/Load overlay.
  - **Visual Critique Round Fix Applied & Re-verified**: Removed duplicate `Resume` button in the System Menu header in favor of a compact `×` close button (`aria-label`), added subtle `backdrop-blur-[2px]`, and switched `Slot 1`–`Slot 6` metadata numerals to crisp `font-sans tabular-nums`.
  - **Verification Scope Note**: The standalone exported `.html` file was thoroughly tested in **JSDOM** (`exportRuntimeBrowser.test.ts`) rather than opened directly in headless Chromium because `src/utils/introSequence.ts` reads `import.meta.env.BASE_URL`, which is unavailable in standalone raw `tsx -e` scripts outside Vite/Vitest.

# VISUAL NOVEL ROOT CAUSE REPORT

**Project:** TaleBound Visual Novel Studio & Export Runtime  
**Scope:** Exhaustive source-code audit of the exported HTML/ZIP runtime (`src/utils/export/*`), in-app React Game Player (`src/components/GamePlayerModal.tsx`, `src/components/player/*`), scene preview (`src/components/ScenePreviewStage.tsx`), and editor branching logic (`src/hooks/project/useSceneActions.ts`, `src/components/steps/scene/SceneBranchingPanel.tsx`, `src/components/steps/scene/SceneFlowPanel.tsx`, `src/components/SceneNodeGraph.tsx`).  
**Constraint:** No code modifications were performed before completing and documenting this root-cause verification report.

---

## 1. Executive Summary of Verified Root Causes

| Reported Issue / Defect | Root Cause Classification | Verified Primary Source(s) |
| :--- | :--- | :--- |
| **A. Dialogue / Scene Counter (`"1 / 6"`) visible to player** | Explicit player-facing counter elements rendered in both export runtime and React player header + top bar | `runtimeRenderer.ts:761-765`, `exportStyles.ts:367-370`, `PlayerSceneView.tsx:307-312`, `PlayerTopBar.tsx:75` |
| **B. Unexpected `"1"` appears after pressing `"Metni Tamamla"`** | **Dual chain**: (1) Editor `addChildScene` silently appends a `SceneChoice` with `label: ''` and non-null `targetSceneId`; (2) Runtime keeps unlabelled choices (`targetSceneId` truthy), hides `choice-list` while typing (`"Metni Tamamla"` shown), and on completion swaps `nextBtn` out while revealing `choice-list` with numeric fallback `resolvedLbl \|\| String(cIdx + 1)` -> **`"1"`** | `useSceneActions.ts:63-105`, `SceneFlowPanel.tsx:307`, `SceneNodeGraph.tsx:588`, `SceneBranchingPanel.tsx:50-54,198-216`, `runtimeRenderer.ts:790-833,870-880`, `GamePlayerModal.tsx:389-396`, `PlayerSceneView.tsx:335-350` |
| **C. `"Ana Menüye Dön"` button inside Dialogue Box** | Back/Previous button in dialogue footer dynamically mutates into `L.backToMenu` / `player.backToMenu` whenever `history.length === 0 && sceneIndex === 0` | `runtimeRenderer.ts:843-856`, `PlayerSceneView.tsx:396-416` |
| **D. Internal technical text & `scene.title` leaked to player** | Technical hints (`clickToComplete`, `clickToContinue`) + internal editor `scene.title` rendered in speaker slot when narration has no `speakerName` | `runtimeRenderer.ts:745-748,756-760,871-883`, `PlayerSceneView.tsx:294-306`, `ScenePreviewStage.tsx:1157-1163` |
| **E. Rapid clicks/taps & keyboard progression defects** | Zero post-completion debounce/cooldown and no double-click (`event.detail > 1`) suppression between completing typewriter and advancing to next scene | `runtimeRenderer.ts:929-950,999-1020`, `GamePlayerModal.tsx:436-445,562-576`, `useTypewriter.ts:63-88` |
| **F. React state batching overwrite bug in choice child creation** | Creating a child scene from an existing unlinked choice calls `onAddChildScene` (which appends a *new* choice) followed immediately by `onUpdateScene` using the stale `scene.choices` closure, overwriting the functional state update | `SceneBranchingPanel.tsx:198-210` |
| **G. Missing core Visual Novel Player systems** | Missing History/Backlog, Auto-Play, Skip-Read, In-Game Text Speed, Save/Load slots, Story Variables/Conditions, and unified In-Game System Menu | `runtimeMediaAndRouting.ts`, `runtimeRenderer.ts`, `GamePlayerModal.tsx`, `types/project.ts` |

---

## 2. Detailed Root Cause Analysis

### Bug A: Scene / Dialogue Counter (`"1 / 6"`, `"Sahne 1 / 6"`) Shown to Player

1. **Export Runtime (`src/utils/export/runtime/runtimeRenderer.ts:761-765`)**:
   ```js
   var counterEl = document.createElement('span');
   counterEl.className = 'counter';
   counterEl.style.fontSize = Math.round(15 * unit) + 'px';
   counterEl.textContent = (state.sceneIndex + 1) + ' / ' + scenes.length;
   headRightEl.appendChild(counterEl);
   ```
   Styled in `src/utils/export/exportStyles.ts:367-370` (`.counter`).
2. **In-App React Player (`src/components/player/PlayerSceneView.tsx:307-312`)**:
   ```tsx
   <span className="opacity-65 tabular-nums" style={{fontSize: `${Math.round(15 * unit)}px`}}>
     {sceneIndex + 1} / {totalScenes}
   </span>
   ```
3. **In-App Player Top Bar (`src/components/player/PlayerTopBar.tsx:75`)**:
   Renders `t('player.sceneLabel', {current: sceneIndex + 1, total: totalScenes})` (`"Sahne 1 / 6"`) even while playing.
4. **Why it breaks VN immersion**: Exposes internal total scene array length (including unreachable/branch scenes in `scenes.length`, which does not even equal actual path length) and breaks narrative suspense for the player. Scene counts belong strictly in the Studio editor, never in player UI.

---

### Bug B: Pressing `"Metni Tamamla"` Reveals Unexpected `"1"` Character

This bug is **not** caused by a stray `select`/`input` value or string concatenation with an integer index. It is caused by a verified 4-step editor + runtime interaction chain:

1. **Step 1 — Editor auto-creates empty-label linked choices**:
   - In `src/components/steps/scene/SceneFlowPanel.tsx:307` and `src/components/SceneNodeGraph.tsx:588`, clicking the **`+ Alt Sahne`** button invokes `onAddChildScene(scene.id)` with **no `choiceLabel` argument**.
   - In `src/hooks/project/useSceneActions.ts:63-105`:
     ```ts
     const labelText = choiceLabel?.trim() || '';
     ...
     const nextChoice: SceneChoice = {
       id: createLocalId('choice'),
       label: labelText, // <-- '' (empty string)
       targetSceneId: childId, // <-- non-null target ID!
     };
     ```
   - Similarly, in `src/components/steps/scene/SceneBranchingPanel.tsx:50-54`, adding a choice creates `{ id, label: '', targetSceneId: null }`, and the user can link `targetSceneId` without entering any label text.
2. **Step 2 — Both runtimes treat empty-label linked choices as active player choices**:
   - Export runtime (`src/utils/export/runtime/runtimeRenderer.ts:790-798`):
     ```js
     if (chObj && ((chObj.label && chObj.label.trim().length > 0) || chObj.targetSceneId)) {
       sceneChoices.push(chObj);
     }
     var hasChoices = sceneChoices.length > 0;
     ```
   - React player (`src/components/GamePlayerModal.tsx:389-396`):
     ```ts
     (activeScene?.choices ?? []).filter(
       (c) => c.label.trim().length > 0 || Boolean(c.targetSceneId),
     )
     ```
   Because `targetSceneId` is truthy (`childId`), `hasChoices` evaluates to `true` even though `choice.label` is `""`.
3. **Step 3 — Typewriter hides choices until `"Metni Tamamla"` completes typing**:
   - Export runtime (`runtimeRenderer.ts:870-880`):
     - While `twState.isTyping === true`: `choiceListEl.style.display = 'none'` and `nextBtn.textContent = L.completeText` (`"Metni Tamamla"`).
     - The moment the player clicks `"Metni Tamamla"` (`advanceOrComplete()` -> `completeTypewriter()` -> `syncTwUi()`), `twState.isTyping` becomes `false`, `hasChoices` is `true`, so **`nextBtn` disappears** and **`choiceListEl` changes to `display: 'flex'`**.
   - React player (`PlayerSceneView.tsx:335, 418-441`): identical `{!isTyping && hasChoices}` reveal upon `completeNow()`.
4. **Step 4 — Both renderers substitute `cIdx + 1` -> `"1"` as the choice button text**:
   - Export runtime (`runtimeRenderer.ts:817-818`):
     ```js
     var resolvedLbl = resolveChoiceLabel(choiceItem).trim();
     lblSpan.textContent = resolvedLbl || String(cIdx + 1);
     ```
   - React player (`PlayerSceneView.tsx:344-349`):
     ```ts
     const choiceLabel = resolveChoiceLabel(...).trim() || `${cIdx + 1}`;
     ```
   - With `cIdx = 0` and `resolvedLbl === ""`, the rendered choice button displays **`"1"`** (plus arrow `→`). Furthermore, because `advanceOrComplete()` executes `if (hasChoices) return;` (`runtimeRenderer.ts:936`, `GamePlayerModal.tsx:443`), clicking the dialogue box stops working until the player clicks `"1"`, which immediately jumps to the linked child scene.

#### Related Editor Stale-Closure Defect (`SceneBranchingPanel.tsx:198-210`)
When a user clicks `createChildFromChoice` on an unlinked choice:
```tsx
const childId = onAddChildScene(scene.id, choice.label);
if (childId) {
  onUpdateScene(scene.id, {
    choices: (scene.choices ?? []).map((c) =>
      c.id === choice.id ? {...c, targetSceneId: childId} : c,
    ),
  });
}
```
`onAddChildScene` queues a functional `setProject` appending a new choice, and `onUpdateScene` immediately queues another `setProject` reading the pre-render `scene.choices` array — dropping the appended choice and leaving confusion around linked vs. unlinked choices.

**Root Cause Fix Strategy (Zero CSS Hacks)**:
1. Clicking `+ Alt Sahne` in `useSceneActions.ts` should link linearly via `parent.nextSceneId = childId` (when parent has no choices and no `nextSceneId`) rather than silently pushing a blank-label `SceneChoice` onto `parent.choices`. If the parent already branches via `choices`, either prompt/assign a descriptive default label or let branching be created explicitly without blank labels.
2. Runtime (`filterPlayableChoices`) must ONLY treat a choice as renderable when it has a **non-empty resolved label** (and satisfies any optional variable conditions). **Never** substitute `String(cIdx + 1)` / `"1"` as a fallback choice label.
3. Add explicit editor validation (`unlabelledChoices` warning in `SceneBranchingPanel` + `projectValidation.ts`) so authors immediately see when a choice lacks button text.
4. Fix the `createChildFromChoice` flow cleanly so creating a child directly from an existing unlinked choice only creates the child scene and links `choice.id` without duplicating a second blank choice.

---

### Bug C: `"Ana Menüye Dön"` Inside the Dialogue Box

1. **Export Runtime (`src/utils/export/runtime/runtimeRenderer.ts:843-856`)**:
   ```js
   prevBtn.textContent = (state.history.length === 0 && state.sceneIndex === 0) ? L.backToMenu : L.prevScene;
   ```
   When at Scene 1 (`sceneIndex === 0`), the dialogue box footer's back button displays `"Ana Menüye Dön"`, placing main menu navigation inside the narrative speech box alongside game HUD navigation.
2. **React Player (`src/components/player/PlayerSceneView.tsx:411-415`)**:
   ```tsx
   {sceneHistoryLength === 0 && sceneIndex === 0 ? t('player.backToMenu') : t('player.prevScene')}
   ```
   Duplicates the exact same defect inside the React dialogue box.

**Root Cause Fix Strategy**: Remove `"Ana Menüye Dön"` from the dialogue box footer in both runtimes (`Geri` is disabled on the first scene when `history.length === 0 && sceneIndex === 0` or omitted cleanly; returning to Main Menu lives exclusively in the dedicated System/Pause Menu `Oyun Menüsü` / `Menü`).

---

### Defect D: Technical Helper Copy & Internal `scene.title` Leak in Dialogue Box

1. **Technical Helper Text**:
   - Export runtime (`runtimeRenderer.ts:756-760, 871-883`): renders `L.clickToComplete` (`"Tamamlamak için tıklayın"`) and `L.clickToContinue` (`"İlerlemek için tıklayın"`).
   - React player (`PlayerSceneView.tsx:300-306`): renders `player.clickToCompleteHint` and `player.clickToContinueHint`.
   - Scene editor preview (`ScenePreviewStage.tsx:1157-1163`): renders `preview.clickToComplete` / `player.clickToContinueHint`.
2. **Internal `scene.title` Leaked to Speaker Header**:
   - Export runtime (`runtimeRenderer.ts:745-748`):
     ```js
     } else {
       speakerEl.style.opacity = '0.7';
       speakerEl.textContent = scene.title || '';
     }
     ```
   - React player (`PlayerSceneView.tsx:294-298`):
     ```tsx
     ) : (
       <span className="opacity-65" style={{fontSize: `${Math.round(15 * unit)}px`}}>
         {activeScene.title}
       </span>
     )}
     ```
   When `speakerName` is intentionally left blank for narration, internal editor scene titles (e.g., `"Sahne 1 - Orman Girişi"`) appear in the dialogue header as if they were a character name or UI label. Narration must omit internal scene titles and render clean prose without technical captions.

---

### Defect E: Input Handling, Double-Click / Double-Tap Skip & Typewriter Timing

1. **Zero Post-Completion Guard**:
   - `runtimeRenderer.ts:929-938` (`advanceOrComplete()`) and `GamePlayerModal.tsx:436-445` (`handleAdvanceOrComplete`) have no cooldown after `completeTypewriter()` / `completeNow()`.
   - A fast mouse double-click, simultaneous mobile touch/click synthesis, or rapid `Enter`/`Space` tap fires `completeTypewriter()` on event #1 and immediately calls `goToNextScene()` on event #2 milliseconds later, skipping the completed line before the player reads it.
2. **Lack of Pointer/Double-Click Deduplication & Mobile Touch Hardening**:
   - Export stylesheet (`exportStyles.ts`) lacks `touch-action: manipulation` on `.dialogue-box`, `.choice-btn`, `.nav-btn`, `.hud-btn`, `.tb-menu-btn`, leaving mobile browsers susceptible to 300ms click delay or double-tap zoom quirks.
   - Browser `MouseEvent.detail > 1` on `.dialogue-box` is unchecked, allowing double-clicks to trigger two state transitions (`complete` -> `next scene`) unintentionally.
3. **Note on Automated Browser / Test Cooldown Balance**:
   - Human double-clicks in browsers carry `e.detail >= 2` or occur inside a tight post-completion window (~180ms after typewriter completion via interactive UI click), whereas scripted programmatic `.click()` calls without user pointer events or keyboard events can respect a guarded timestamp window with fake-timer test coverage. Using both `e.detail > 1` filtering and a tracked `completedAtMs` debounce (~180ms real-time cooldown) guarantees zero accidental skips for real mouse, touch, and keyboard players while keeping deterministic unit/browser tests verifiable.

---

### Defect F: Missing Production Visual Novel Player Features

Compared to a complete Visual Novel player runtime, both the Export Runtime and In-App React Player currently lack:
1. **Dialogue History / Backlog (`Geçmiş`)**: Log of spoken speakers, dialogue lines, and choices made along the current route, scrollable with keyboard (`H`) and button toggle.
2. **Auto-Play Mode (`Otomatik`)**: Timed automatic advancement after typewriter finishes (respecting pending choices by pausing cleanly on decision nodes) with configurable hold delay proportional to line length + user speed.
3. **Skip Read Mode (`Atla`)**: Fast-forwards dialogue scenes already seen in the current playthrough (persisted safely in origin-isolated `localStorage`), automatically pausing on unread scenes or choice screens.
4. **In-Game Text Speed (`Metin Hızı`) & Audio Controls**: Live player adjustment (`Yavaş / Orta / Hızlı / Anlık`) overriding or scaling project defaults cleanly.
5. **Save & Load Slots (`Kaydet / Yükle`)**: Multi-slot persistence (`localStorage` isolated under `talebound_vn_saves_<gameKey>` with strict `try/catch` safety and schema validation), storing `sceneId`/`sceneIndex`, `activeAudioId`, `history`, `dialogueLog`, and `variables`, so saving and loading resumes mid-story accurately.
6. **Story Variables, Choice Effects & Conditional Branches**: Optional scene/choice state effects (`set`, `add`, `toggle`, `clear`) and choice visibility conditions (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `truthy`), rolled back cleanly when navigating backwards (`Geri`).
7. **Dedicated In-Game System Menu (`Oyun Menüsü`)**: Single clean modal accessible via `Menü` button or `Esc` during gameplay holding Save, Load, History, Settings, Resume, and Return to Main Menu — keeping the dialogue box itself pure and focused on reading & choices.

import {DEFAULT_GAME_FONT_FAMILY} from '../dialogueBoxStyle';
import {sanitizeGameFontFamily} from '../exportSecurity';

const GOOGLE_FONT_SPECS: Record<string, string> = {
  'Bricolage Grotesque': 'Bricolage+Grotesque:wght@400;600;700',
  'Chakra Petch': 'Chakra+Petch:wght@400;600;700',
  'Cormorant Garamond': 'Cormorant+Garamond:wght@500;600;700',
  'Courier Prime': 'Courier+Prime:wght@400;700',
  'JetBrains Mono': 'JetBrains+Mono:wght@400;600',
  Lora: 'Lora:wght@400;600;700',
  Nunito: 'Nunito:wght@400;600;700',
  'Pixelify Sans': 'Pixelify+Sans:wght@400;600;700',
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;600;700',
  Silkscreen: 'Silkscreen:wght@400;700',
  'Noto Sans': 'Noto+Sans:wght@400;600;700',
};

export function buildGoogleFontsHeadTags(
  fontFamily: string,
  options?: {offlineStrict?: boolean; extraFonts?: string[]},
): string {
  if (options?.offlineStrict) {
    return '';
  }
  const clean = sanitizeGameFontFamily(fontFamily, DEFAULT_GAME_FONT_FAMILY);
  const families = new Set<string>();
  const primarySpec = GOOGLE_FONT_SPECS[clean];
  if (primarySpec) {
    families.add(primarySpec);
  }
  for (const extra of options?.extraFonts ?? []) {
    const extraClean = sanitizeGameFontFamily(extra, '');
    const extraSpec = GOOGLE_FONT_SPECS[extraClean];
    if (extraSpec) {
      families.add(extraSpec);
    }
  }
  if (families.size === 0) {
    return '';
  }
  const familyParams = Array.from(families).map((f) => `family=${f}`).join('&');
  return [
    '  <link rel="preconnect" href="https://fonts.googleapis.com" />',
    '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    `  <link href="https://fonts.googleapis.com/css2?${familyParams}&display=swap" rel="stylesheet" />`,
  ].join('\n');
}

const EXPORT_STYLESHEET_CSS = `    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #05070e;
      color: #f1f5f9;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .viewport {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      background: #05070e;
    }
    .viewport:fullscreen {
      padding: 8px;
    }
    .stage-frame {
      position: relative;
      overflow: hidden;
      border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.14);
      background: #090b11;
      box-shadow: 0 24px 60px rgba(0,0,0,0.65);
      flex-shrink: 0;
    }
    .stage {
      position: relative;
      overflow: hidden;
      background: #090b11;
      user-select: none;
      transform-origin: top left;
      touch-action: manipulation;
    }
    .bg-layer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.82), rgba(0,0,0,0.45), rgba(0,0,0,0.35));
    }
    .hud {
      position: absolute;
      top: 18px;
      right: 18px;
      z-index: 40;
      display: flex;
      gap: 10px;
      align-items: center;
    }
    [dir="rtl"] .hud {
      right: auto;
      left: 18px;
    }
    .hud-btn {
      appearance: none;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(7,10,20,0.78);
      color: #f8fafc;
      font-weight: 600;
      border-radius: 10px;
      cursor: pointer;
      backdrop-filter: blur(6px);
      font-family: inherit;
    }
    .hud-btn:hover { background: rgba(15,23,42,0.92); }
    .menu-overlay {
      position: relative;
      z-index: 20;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    [dir="rtl"] .menu-overlay {
      direction: rtl;
    }
    .menu-title {
      margin: 0;
      font-weight: 700;
      line-height: 1.15;
      max-width: 85%;
    }
    .menu-subtitle {
      margin: 14px 0 0;
      opacity: 0.88;
      max-width: 78%;
      line-height: 1.45;
    }
    .menu-actions {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .menu-actions-col {
      display: flex;
      flex-direction: column;
      align-items: stretch;
    }
    .tb-menu-btn {
      appearance: none;
      display: flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      cursor: pointer;
      font-family: inherit;
      --tb-btn-active-stroke: var(--tb-btn-stroke);
      background-color: var(--tb-btn-bg);
      color: var(--tb-btn-fg);
      border-color: var(--tb-btn-stroke);
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
    }
    .tb-menu-btn:hover,
    .tb-menu-btn:focus-visible {
      --tb-btn-active-stroke: var(--tb-btn-hover-stroke);
      background-color: var(--tb-btn-hover-bg);
      color: var(--tb-btn-hover-fg);
      border-color: var(--tb-btn-hover-stroke);
    }
    .tb-menu-btn:active { transform: scale(0.97); }
    .start-btn {
      font-weight: 700;
    }
    .menu-secondary-btn {
      font-weight: 600;
    }
    .lang-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .lang-btn {
      appearance: none;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(7,10,20,0.78);
      color: #f8fafc;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }
    .lang-dropdown {
      position: relative;
      display: inline-block;
    }
    .lang-trigger {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(7,10,20,0.86);
      color: #f8fafc;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }
    .lang-menu {
      position: absolute;
      right: 0;
      top: 100%;
      margin-top: 6px;
      min-width: 100%;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.22);
      background: #0b0f1a;
      box-shadow: 0 14px 32px rgba(0,0,0,0.65);
      overflow: hidden;
      z-index: 60;
      display: none;
    }
    [dir="rtl"] .lang-menu {
      right: auto;
      left: 0;
    }
    .lang-menu.open { display: block; }
    .lang-option {
      appearance: none;
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border: 0;
      background: transparent;
      color: #f8fafc;
      text-align: left;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      font-family: inherit;
    }
    [dir="rtl"] .lang-option {
      direction: rtl;
      text-align: right;
    }
    .lang-option:hover { background: rgba(255,255,255,0.1); }
    .panel-overlay {
      position: relative;
      z-index: 30;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    [dir="rtl"] .panel-overlay {
      direction: rtl;
    }
    .panel-card {
      width: 100%;
      max-width: 78%;
      max-height: 86%;
      overflow-y: auto;
      text-align: left;
    }
    [dir="rtl"] .panel-card {
      text-align: right;
    }
    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 1px solid rgba(255,255,255,0.14);
    }
    .panel-list {
      display: flex;
      flex-direction: column;
    }
    .panel-row {
      border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.1);
      background: rgba(0,0,0,0.25);
    }
    .panel-row-flex {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }
    .panel-row-value {
      white-space: pre-line;
      line-height: 1.5;
    }
    .volume-range {
      width: 100%;
      cursor: pointer;
      margin-top: 8px;
    }
    .char-layer {
      position: absolute;
      inset: 0;
      z-index: 15;
      pointer-events: none;
    }
    .char-node {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .char-sprite {
      width: auto;
      object-fit: contain;
      filter: drop-shadow(0 8px 16px rgba(0,0,0,0.45));
    }
    .dialogue-wrap {
      position: absolute;
      z-index: 30;
      transition: opacity 0.28s ease;
    }
    [dir="rtl"] .dialogue-wrap {
      direction: rtl;
    }
    .dialogue-box {
      cursor: pointer;
      touch-action: manipulation;
    }
    .tw-cursor {
      display: inline-block;
      margin-left: 2px;
      font-weight: 700;
      animation: twBlink 0.7s infinite;
    }
    [dir="rtl"] .tw-cursor {
      margin-left: 0;
      margin-right: 2px;
    }
    .tw-continue-glyph {
      display: inline-block;
      margin-left: 6px;
      font-weight: 700;
      animation: tbContinuePulse 1.15s ease-in-out infinite;
    }
    [dir="rtl"] .tw-continue-glyph {
      margin-left: 0;
      margin-right: 6px;
    }
    @keyframes twBlink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.2; }
    }
    @keyframes tbContinuePulse {
      0%, 100% { transform: translateY(0); opacity: 0.65; }
      50% { transform: translateY(2px); opacity: 1; }
    }
    .dialogue-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      gap: 12px;
      min-height: 1.2em;
    }
    .speaker { font-weight: 700; }
    .dialogue-text {
      margin: 0;
      line-height: 1.55;
      min-height: 2.8em;
      text-align: left;
      white-space: pre-wrap;
    }
    [dir="rtl"] .dialogue-text {
      text-align: right;
    }
    .dialogue-nav {
      border-top: 1px solid rgba(255,255,255,0.12);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .vn-quick-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .nav-btn {
      appearance: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      touch-action: manipulation;
    }
    .nav-btn:disabled {
      opacity: 0.38;
      cursor: not-allowed;
    }
    .vn-action-btn {
      appearance: none;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.2);
      background: rgba(7,10,20,0.45);
      color: inherit;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      touch-action: manipulation;
      transition: background-color 0.14s ease, border-color 0.14s ease;
    }
    .vn-action-btn:hover { background: rgba(255,255,255,0.12); }
    .vn-action-btn:disabled { opacity: 0.38; cursor: not-allowed; }
    .vn-action-btn.active {
      background: rgba(245,176,65,0.22);
      border-color: rgba(245,176,65,0.85);
    }
    .vn-modal-backdrop {
      position: absolute;
      inset: 0;
      z-index: 70;
      background: rgba(4, 6, 12, 0.78);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .vn-modal-card {
      width: 100%;
      max-width: 720px;
      max-height: 86%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .vn-modal-body {
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .vn-history-entry {
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.1);
      background: rgba(0,0,0,0.28);
      padding: 10px 14px;
    }
    .vn-slot-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
    }
    .vn-slot-card {
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(0,0,0,0.3);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      text-align: left;
    }
    .vn-auto-slot-card {
      border-color: rgba(245,176,65,0.45);
      background: rgba(69,39,10,0.28);
    }
    .vn-save-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(0,0,0,0.28);
      padding: 8px 10px;
    }
    .vn-save-name-input {
      min-width: 160px;
      flex: 1;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.18);
      background: rgba(0,0,0,0.42);
      color: #f8fafc;
      padding: 6px 10px;
      font-family: inherit;
    }
    .vn-storage-note {
      margin: 0;
      font-size: 11px;
      opacity: 0.72;
      line-height: 1.4;
    }
    .vn-import-error {
      border-radius: 8px;
      border: 1px solid rgba(244,63,94,0.55);
      background: rgba(76,5,25,0.55);
      color: #fecdd3;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
    }
    .vn-overwrite-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-radius: 10px;
      border: 1px solid rgba(245,176,65,0.65);
      background: rgba(69,39,10,0.48);
      padding: 10px 12px;
    }
    .vn-gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
    }
    .vn-gallery-item {
      margin: 0;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.15);
      background: rgba(0,0,0,0.34);
      overflow: hidden;
    }
    .vn-gallery-img {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }
    .vn-gallery-cap {
      padding: 6px 8px;
      font-size: 12px;
      opacity: 0.85;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tb-custom-menu-stage {
      position: absolute;
      inset: 0;
      z-index: 20;
    }
    .tb-custom-menu-item {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    .tb-menu-btn:disabled {
      opacity: 0.68;
      filter: saturate(0.55);
      cursor: not-allowed;
    }
    .tb-menu-logo-img {
      display: block;
      object-fit: contain;
    }
    [dir="rtl"] .vn-slot-card { text-align: right; }
    .vn-speed-group {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .vn-speed-btn {
      appearance: none;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(0,0,0,0.35);
      color: inherit;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }
    .vn-toast {
      position: absolute;
      left: 50%;
      top: 18px;
      transform: translateX(-50%);
      z-index: 80;
      background: rgba(7,10,20,0.92);
      border: 1px solid rgba(245,176,65,0.55);
      color: #f8fafc;
      border-radius: 10px;
      font-weight: 600;
      pointer-events: none;
      box-shadow: 0 10px 26px rgba(0,0,0,0.55);
    }
    .choice-list {
      display: flex;
      flex-direction: column;
    }
    .choice-btn {
      appearance: none;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      text-align: left;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      transition: transform 0.14s ease, filter 0.14s ease;
    }
    [dir="rtl"] .choice-btn {
      text-align: right;
    }
    .choice-btn:hover {
      filter: brightness(1.1);
      transform: translateX(2px);
    }
    [dir="rtl"] .choice-btn:hover {
      transform: translateX(-2px);
    }
    .choice-btn:active { transform: scale(0.99); }
    .wait-hint {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      z-index: 25;
      background: rgba(0,0,0,0.75);
      color: #e2e8f0;
      border-radius: 8px;
      white-space: nowrap;
    }
    .hidden { opacity: 0; pointer-events: none; }
    .tb-intro-screen {
      position: absolute;
      inset: 0;
      z-index: 30;
      background:
        radial-gradient(circle at 50% 48%, rgba(206, 151, 90, 0.08) 0%, rgba(9, 11, 17, 0) 58%),
        #090b11;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      user-select: none;
      opacity: 1;
      transition: opacity 0.8s ease-out;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .tb-intro-screen.fading { opacity: 0; }
    .tb-intro-center {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .tb-intro-logo-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      animation: tbIntroLogoReveal 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .tb-intro-logo-img {
      display: block;
      object-fit: contain;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .tb-intro-fallback {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      padding: 24px;
    }
    .tb-dev-intro-screen {
      position: absolute;
      inset: 0;
      z-index: 30;
      background: #080809;
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
      opacity: 1;
      transition: opacity 0.4s ease-out;
    }
    .tb-dev-intro-screen.fading { opacity: 0; }
    .tb-dev-intro-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      animation: tbDevIntroIn 0.35s ease-out forwards;
    }
    .tb-intro-skip-hint {
      position: absolute;
      left: 0;
      right: 0;
      text-align: center;
      pointer-events: none;
      letter-spacing: 0.025em;
      color: rgba(238, 217, 183, 0.72);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.75);
    }
    @keyframes tbIntroLogoReveal {
      from { opacity: 0; transform: scale(0.94); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes tbDevIntroIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tb-intro-logo-wrap,
      .tb-dev-intro-img {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }`;

export function buildExportStylesheetCss(): string {
  return EXPORT_STYLESHEET_CSS;
}

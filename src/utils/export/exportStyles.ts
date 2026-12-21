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
    @keyframes twBlink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.2; }
    }
    .dialogue-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      gap: 12px;
    }
    .speaker { font-weight: 700; }
    .counter {
      opacity: 0.7;
      font-variant-numeric: tabular-nums;
    }
    .dialogue-text {
      margin: 0;
      line-height: 1.55;
      min-height: 2.8em;
      text-align: left;
    }
    [dir="rtl"] .dialogue-text {
      text-align: right;
    }
    .dialogue-nav {
      border-top: 1px solid rgba(255,255,255,0.12);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .nav-btn {
      appearance: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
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
      background: #080809;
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
      mix-blend-mode: lighten;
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
      border-radius: 12px;
      border: 1px solid #2E2821;
      background: #11100F;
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

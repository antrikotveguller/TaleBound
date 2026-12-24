import type {GuideDiagramKind} from '../data/guide/types';
import type {UiLanguageCode} from '../types/project';

interface GuideDiagramProps {
  kind: GuideDiagramKind;
  caption?: string;
  lang: UiLanguageCode;
}

const LABELS: Record<
  UiLanguageCode,
  {
    wf: [string, string, string, string, string];
    anchor: string;
    zLayer: string;
    branchScene: string;
    choiceA: string;
    choiceB: string;
    cond: string;
    autoSlot: string;
    manualSlots: string;
    html: string;
    zip: string;
    pwa: string;
    idb: string;
    pwaLayers: [string, string, string];
  }
> = {
  tr: {
    wf: ['1. Görsel Tasarım', '2. Ana Menü', '3. Sahne Editörü', '4. Özet', '5. Export'],
    anchor: 'Çapa (9 nokta)',
    zLayer: 'Z: -100 … +100',
    branchScene: 'Sahne A',
    choiceA: 'Seçim 1 → Sahne B',
    choiceB: 'Seçim 2 (Koşullu) → Sahne C',
    cond: 'değişken kontrolü',
    autoSlot: 'Slot 0 · Otomatik',
    manualSlots: 'Slot 1 – 6 · Manuel',
    html: 'Tek HTML\n(Base64)',
    zip: 'ZIP Paketi\n(index + assets)',
    pwa: 'PWA Paketi\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['App Identity (İkon / Renk)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
  az: {
    wf: ['1. Vizual Dizayn', '2. Əsas Menyu', '3. Səhnə Redaktoru', '4. Xülasə', '5. İxrac'],
    anchor: 'Lövbər (9 nöqtə)',
    zLayer: 'Z: -100 … +100',
    branchScene: 'Səhnə A',
    choiceA: 'Seçim 1 → Səhnə B',
    choiceB: 'Seçim 2 (Şərtli) → Səhnə C',
    cond: 'dəyişən yoxlanışı',
    autoSlot: 'Yuva 0 · Avtomatik',
    manualSlots: 'Yuva 1 – 6 · Əl ilə',
    html: 'Tək HTML\n(Base64)',
    zip: 'ZIP Paketi\n(index + assets)',
    pwa: 'PWA Paketi\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['App Identity (İkon / Rəng)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
  en: {
    wf: ['1. Visual Design', '2. Main Menu', '3. Scene Editor', '4. Summary', '5. Export'],
    anchor: 'Anchor (9 pts)',
    zLayer: 'Z: -100 … +100',
    branchScene: 'Scene A',
    choiceA: 'Choice 1 → Scene B',
    choiceB: 'Choice 2 (Cond.) → Scene C',
    cond: 'variable check',
    autoSlot: 'Slot 0 · Auto-Save',
    manualSlots: 'Slots 1 – 6 · Manual',
    html: 'Single HTML\n(Base64)',
    zip: 'ZIP Package\n(index + assets)',
    pwa: 'PWA Package\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['App Identity (Icons / Colors)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
  es: {
    wf: ['1. Diseño Visual', '2. Menú Principal', '3. Editor de Escenas', '4. Resumen', '5. Exportar'],
    anchor: 'Anclaje (9 pts)',
    zLayer: 'Z: -100 … +100',
    branchScene: 'Escena A',
    choiceA: 'Opción 1 → Escena B',
    choiceB: 'Opción 2 (Cond.) → Escena C',
    cond: 'condición de variable',
    autoSlot: 'Ranura 0 · Auto',
    manualSlots: 'Ranuras 1 – 6 · Manual',
    html: 'HTML único\n(Base64)',
    zip: 'Paquete ZIP\n(index + assets)',
    pwa: 'Paquete PWA\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['Identidad App (Iconos / Color)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
  fr: {
    wf: ['1. Design Visuel', '2. Menu Principal', '3. Éditeur de Scènes', '4. Résumé', '5. Export'],
    anchor: 'Ancrage (9 pts)',
    zLayer: 'Z : -100 … +100',
    branchScene: 'Scène A',
    choiceA: 'Choix 1 → Scène B',
    choiceB: 'Choix 2 (Cond.) → Scène C',
    cond: 'test de variable',
    autoSlot: 'Empl. 0 · Auto',
    manualSlots: 'Empl. 1 – 6 · Manuel',
    html: 'HTML unique\n(Base64)',
    zip: 'Paquet ZIP\n(index + assets)',
    pwa: 'Paquet PWA\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['Identité App (Icônes / Couleur)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
  ru: {
    wf: ['1. Визуальный дизайн', '2. Главное меню', '3. Редактор сцен', '4. Сводка', '5. Экспорт'],
    anchor: 'Якорь (9 точек)',
    zLayer: 'Z: -100 … +100',
    branchScene: 'Сцена A',
    choiceA: 'Выбор 1 → Сцена B',
    choiceB: 'Выбор 2 (усл.) → Сцена C',
    cond: 'проверка переменной',
    autoSlot: 'Слот 0 · Авто',
    manualSlots: 'Слоты 1 – 6 · Вручную',
    html: 'Один HTML\n(Base64)',
    zip: 'ZIP-пакет\n(index + assets)',
    pwa: 'PWA-пакет\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['App Identity (Иконки / Цвета)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
  ja: {
    wf: ['1. ビジュアル設計', '2. メインメニュー', '3. シーン編集', '4. 概要', '5. 書出し'],
    anchor: 'アンカー (9点)',
    zLayer: 'Z: -100 … +100',
    branchScene: 'シーン A',
    choiceA: '選択肢 1 → シーン B',
    choiceB: '選択肢 2 (条件) → シーン C',
    cond: '変数チェック',
    autoSlot: 'スロット 0 · 自動',
    manualSlots: 'スロット 1–6 · 手動',
    html: '単一 HTML\n(Base64)',
    zip: 'ZIP パッケージ\n(index + assets)',
    pwa: 'PWA パッケージ\n(Manifest + SW)',
    idb: 'IndexedDB',
    pwaLayers: ['App Identity (アイコン・色)', 'manifest.webmanifest', 'sw.js + offline.html'],
  },
};

export function GuideDiagram({kind, caption, lang}: GuideDiagramProps) {
  const l = LABELS[lang] ?? LABELS.en;

  return (
    <figure className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
      {kind === 'workflow' && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {l.wf.map((label, idx) => (
            <div key={label} className="flex items-center gap-2">
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap ${
                  idx === 0 || idx === 4
                    ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                }`}
              >
                {label}
              </div>
              {idx < 4 && (
                <span aria-hidden="true" className="text-[var(--ui-text-subtle)] text-xs font-bold">
                  →
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {kind === 'coords' && (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-6">
          <div className="relative h-32 w-52 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-bg-subtle)]">
            <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--ui-border-strong)]" />
            <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-[var(--ui-border-strong)]" />
            <span className="absolute left-1.5 top-1 font-studio-mono text-[10px] text-[var(--ui-text-subtle)]">
              0,0
            </span>
            <span className="absolute right-1.5 top-1 font-studio-mono text-[10px] text-[var(--ui-accent-fg)]">
              +X →
            </span>
            <span className="absolute bottom-1 left-1.5 font-studio-mono text-[10px] text-[var(--ui-accent-fg)]">
              +Y ↓
            </span>
            <div className="relative z-10 mx-auto mt-9 flex h-12 w-24 items-center justify-center rounded border border-[var(--ui-accent)] bg-[var(--ui-surface-2)] text-[10px] font-semibold text-[var(--ui-accent-fg)] shadow-sm">
              (X, Y, Z)
            </div>
          </div>
          <div className="flex flex-col gap-1.5 text-xs text-[var(--ui-text-muted)]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--ui-accent-fg)]" />
              <span>{l.anchor}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--ui-text-subtle)]" />
              <span className="font-studio-mono">{l.zLayer}</span>
            </div>
            <div className="font-studio-mono text-[11px] text-[var(--ui-text-subtle)]">
              unit: % / px / center
            </div>
          </div>
        </div>
      )}

      {kind === 'branching' && (
        <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center sm:gap-4">
          <div className="rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-fg)]">
            {l.branchScene}
          </div>
          <span aria-hidden="true" className="hidden text-[var(--ui-text-subtle)] sm:inline">
            ⟶
          </span>
          <div className="flex flex-col gap-2">
            <div className="rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-3 py-1.5 text-xs text-[var(--ui-text)]">
              {l.choiceA}
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] px-3 py-1.5 text-xs text-[var(--ui-warning-text)]">
              <span>{l.choiceB}</span>
              <span className="font-studio-mono text-[10px] opacity-80">({l.cond})</span>
            </div>
          </div>
        </div>
      )}

      {kind === 'save-slots' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-center gap-2 text-xs">
            <span className="rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-2.5 py-1 font-studio-mono text-[11px] text-[var(--ui-text-muted)]">
              {l.idb}
            </span>
            <span className="text-[var(--ui-text-subtle)]">→</span>
            <span className="rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1 font-semibold text-[var(--ui-accent-fg)]">
              {l.autoSlot}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-2 text-center font-studio-mono text-xs font-semibold text-[var(--ui-text)]"
              >
                #{slot}
              </div>
            ))}
          </div>
          <p className="text-center text-[11px] text-[var(--ui-text-subtle)]">{l.manualSlots}</p>
        </div>
      )}

      {kind === 'export-modes' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            {label: l.html, accent: 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'},
            {label: l.zip, accent: 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]'},
            {label: l.pwa, accent: 'border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'},
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-lg border px-3 py-3 text-center text-xs font-semibold whitespace-pre-line ${item.accent}`}
            >
              {item.label}
            </div>
          ))}
        </div>
      )}

      {kind === 'pwa-layers' && (
        <div className="flex flex-col items-center gap-1.5">
          {l.pwaLayers.map((layer, idx) => (
            <div
              key={layer}
              className={`w-full max-w-md rounded-lg border px-3 py-2 text-center text-xs font-medium ${
                idx === 0
                  ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                  : idx === 1
                    ? 'border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] font-studio-mono'
                    : 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)] font-studio-mono'
              }`}
            >
              {layer}
            </div>
          ))}
        </div>
      )}

      {caption && (
        <figcaption className="mt-2.5 text-center text-[11px] text-[var(--ui-text-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

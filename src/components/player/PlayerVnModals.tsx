import {useRef, useState} from 'react';
import {
  Download,
  FolderOpen,
  History,
  Home,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {getLanguageDirection} from '../../data/turkicLanguages';
import {useI18n} from '../../i18n/I18nContext';
import {ThemeSettings} from '../../types/project';
import {getDialogueBoxCss} from '../../utils/dialogueBoxStyle';
import {
  resolveFallbackOverwriteSlot,
  VN_AUTO_SAVE_SLOT,
  VN_SAVE_SLOTS,
  VnDialogueLogEntry,
  VnSaveSlotData,
  VnTextSpeedPreset,
} from '../../utils/vnPlayerEngine';
import {PlayerScreen} from './PlayerTopBar';

export type VnActiveModal = 'menu' | 'history' | 'save' | 'load' | 'settings' | 'gallery' | null;

export interface GalleryPreviewItem {
  id: string;
  label: string;
  url: string;
}

interface PlayerVnModalsProps {
  activeModal: VnActiveModal;
  screen: PlayerScreen;
  theme: ThemeSettings;
  unit: number;
  dialogueBackground: string;
  activePlayerLang: string;
  toastMessage: string | null;
  dialogueLog: VnDialogueLogEntry[];
  saveSlots: Record<number, VnSaveSlotData>;
  galleryItems?: GalleryPreviewItem[];
  importError?: string | null;
  pendingImportSave?: VnSaveSlotData | null;
  textSpeedPreset: VnTextSpeedPreset;
  isMuted: boolean;
  volumePct: number;
  onCloseModal: () => void;
  onOpenModal: (modal: VnActiveModal) => void;
  onRestartGame: () => void;
  onReturnToMenu: () => void;
  onSaveToSlot: (slot: number, saveName?: string) => void;
  onLoadFromSlot: (slot: number) => void;
  onDeleteSaveSlot: (slot: number) => void;
  onExportSaveSlot?: (slot: number) => void;
  onImportSaveFile?: (file: File) => void;
  onConfirmImportOverwrite?: (slot: number) => void;
  onCancelImportOverwrite?: () => void;
  onSelectTextSpeedPreset: (preset: VnTextSpeedPreset) => void;
  onToggleMute: () => void;
  onChangeVolume: (val: number) => void;
}

const SPEED_OPTIONS: ReadonlyArray<{preset: VnTextSpeedPreset; labelKey: string}> = [
  {preset: 'scene', labelKey: 'player.speedScene'},
  {preset: 'slow', labelKey: 'player.speedSlow'},
  {preset: 'medium', labelKey: 'player.speedMedium'},
  {preset: 'fast', labelKey: 'player.speedFast'},
  {preset: 'instant', labelKey: 'player.speedInstant'},
];

export function PlayerVnModals({
  activeModal,
  screen,
  theme,
  unit,
  dialogueBackground,
  activePlayerLang,
  toastMessage,
  dialogueLog,
  saveSlots,
  galleryItems = [],
  importError,
  pendingImportSave,
  textSpeedPreset,
  isMuted,
  volumePct,
  onCloseModal,
  onOpenModal,
  onRestartGame,
  onReturnToMenu,
  onSaveToSlot,
  onLoadFromSlot,
  onDeleteSaveSlot,
  onExportSaveSlot,
  onImportSaveFile,
  onConfirmImportOverwrite,
  onCancelImportOverwrite,
  onSelectTextSpeedPreset,
  onToggleMute,
  onChangeVolume,
}: PlayerVnModalsProps) {
  const {t} = useI18n();
  const activeDir = getLanguageDirection(activePlayerLang);
  const [pendingOverwriteSlot, setPendingOverwriteSlot] = useState<number | null>(null);
  const [selectedImportSlot, setSelectedImportSlot] = useState<number | null>(null);
  const [draftSaveName, setDraftSaveName] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveOverwriteSlot = pendingImportSave
    ? (selectedImportSlot ?? resolveFallbackOverwriteSlot(pendingImportSave.slot))
    : pendingOverwriteSlot;

  const handleRequestSave = (slot: number) => {
    if (saveSlots[slot]) {
      onCancelImportOverwrite?.();
      setSelectedImportSlot(null);
      setPendingOverwriteSlot(slot);
      return;
    }
    onSaveToSlot(slot, draftSaveName.trim() || undefined);
    setDraftSaveName('');
  };

  const handleConfirmOverwrite = () => {
    if (pendingImportSave) {
      const target = effectiveOverwriteSlot ?? resolveFallbackOverwriteSlot(pendingImportSave.slot);
      onConfirmImportOverwrite?.(target);
      setSelectedImportSlot(null);
      return;
    }
    if (pendingOverwriteSlot === null) return;
    onSaveToSlot(pendingOverwriteSlot, draftSaveName.trim() || undefined);
    setPendingOverwriteSlot(null);
    setDraftSaveName('');
  };

  const handleCancelOverwrite = () => {
    if (pendingImportSave) {
      onCancelImportOverwrite?.();
      setSelectedImportSlot(null);
    }
    setPendingOverwriteSlot(null);
  };

  const autoSaveData = saveSlots[VN_AUTO_SAVE_SLOT];

  const renderSlotCard = (slot: number, isAuto: boolean) => {
    const slotData = saveSlots[slot];
    const titleLabel = isAuto
      ? t('player.autoSaveLabel')
      : t('player.slotLabel', {slot});

    return (
      <div
        key={slot}
        className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
          isAuto ? 'border-amber-400/40 bg-amber-950/20' : 'border-white/15 bg-black/35'
        }`}
      >
        <div className="flex items-center justify-between gap-2 font-sans">
          <span
            className="font-bold tabular-nums"
            style={{
              color: theme.accentColor,
              fontSize: `${Math.round(14 * unit)}px`,
            }}
          >
            {titleLabel}
          </span>
          {slotData && (
            <span
              className="opacity-70 tabular-nums"
              style={{fontSize: `${Math.round(11 * unit)}px`}}
            >
              {new Date(slotData.savedAt).toLocaleString()}
            </span>
          )}
        </div>

        {slotData?.saveName && (
          <div className="truncate font-sans text-xs font-semibold text-white/95">
            {slotData.saveName}
          </div>
        )}

        <p
          className="line-clamp-2 opacity-85"
          style={{
            fontSize: `${Math.round(13 * unit)}px`,
            minHeight: '2.4em',
          }}
        >
          {slotData
            ? slotData.speaker
              ? `${slotData.speaker}: ${slotData.excerpt || '...'}`
              : slotData.excerpt || '...'
            : t('player.emptySlot')}
        </p>

        {slotData?.characterSummary && (
          <div className="truncate font-sans text-[11px] opacity-65">
            {slotData.characterSummary}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {activeModal === 'save' && !isAuto ? (
            <button
              type="button"
              onClick={() => handleRequestSave(slot)}
              className="flex-1 rounded-lg font-semibold text-[#070A14]"
              style={{
                backgroundColor: theme.accentColor,
                padding: `${Math.round(6 * unit)}px ${Math.round(10 * unit)}px`,
                fontSize: `${Math.round(13 * unit)}px`,
              }}
            >
              {t('player.saveBtn')}
            </button>
          ) : (
            <button
              type="button"
              disabled={!slotData}
              onClick={() => slotData && onLoadFromSlot(slot)}
              className="flex-1 rounded-lg font-semibold text-[#070A14] disabled:cursor-not-allowed disabled:opacity-35"
              style={{
                backgroundColor: theme.accentColor,
                padding: `${Math.round(6 * unit)}px ${Math.round(10 * unit)}px`,
                fontSize: `${Math.round(13 * unit)}px`,
              }}
            >
              {t('player.loadBtn')}
            </button>
          )}

          {slotData && onExportSaveSlot && (
            <button
              type="button"
              aria-label={`${titleLabel} - ${t('player.exportSaveBtn')}`}
              onClick={() => onExportSaveSlot(slot)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 font-sans text-[11px] font-medium hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t('player.exportSaveBtn')}</span>
            </button>
          )}

          {slotData && (
            <button
              type="button"
              aria-label={`${titleLabel} - ${t('player.deleteSlot')}`}
              onClick={() => onDeleteSaveSlot(slot)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 font-sans text-[11px] font-medium hover:bg-white/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-lg border font-semibold whitespace-nowrap"
          style={{
            top: `${Math.round(18 * unit)}px`,
            padding: `${Math.round(8 * unit)}px ${Math.round(16 * unit)}px`,
            fontSize: `${Math.round(14 * unit)}px`,
            backgroundColor: 'rgba(10, 14, 24, 0.92)',
            borderColor: theme.accentColor,
            color: theme.accentColor,
          }}
        >
          {toastMessage}
        </div>
      )}

      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setPendingOverwriteSlot(null);
            setSelectedImportSlot(null);
            onCloseModal();
          }}
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-[2px]"
          style={{padding: `${Math.round(20 * unit)}px`}}
        >
          <div
            dir={activeDir}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88%] w-full max-w-[820px] flex-col"
            style={{
              ...getDialogueBoxCss({
                borderStyle: theme.dialogueBorderStyle,
                borderColor: theme.borderColor,
                backgroundColor: dialogueBackground,
                unit,
                variant: 'card',
              }),
              color: theme.textColor,
              padding: `${Math.round(22 * unit)}px ${Math.round(26 * unit)}px`,
            }}
          >
            <div
              className="flex items-center justify-between gap-3 border-b border-white/15"
              style={{
                paddingBottom: `${Math.round(12 * unit)}px`,
                marginBottom: `${Math.round(14 * unit)}px`,
              }}
            >
              <h2
                className="font-bold tracking-tight"
                style={{color: theme.accentColor, fontSize: `${Math.round(24 * unit)}px`}}
              >
                {activeModal === 'menu'
                  ? t('player.systemMenuTitle')
                  : activeModal === 'history'
                    ? t('player.historyTitle')
                    : activeModal === 'gallery'
                      ? t('player.galleryTitle')
                      : activeModal === 'save' || activeModal === 'load'
                        ? t('player.saveLoadTitle')
                        : t('player.settingsTitle')}
              </h2>

              <button
                type="button"
                aria-label={t('player.resumeBtn')}
                onClick={() => {
                  setPendingOverwriteSlot(null);
                  setSelectedImportSlot(null);
                  onCloseModal();
                }}
                className="inline-flex items-center justify-center rounded-lg border font-medium transition-opacity hover:opacity-90"
                style={{
                  borderColor: `${theme.borderColor}88`,
                  color: theme.textColor,
                  padding: `${Math.round(6 * unit)}px ${Math.round(activeModal === 'menu' || screen !== 'playing' ? 10 : 12) * unit}px`,
                  fontSize: `${Math.round(14 * unit)}px`,
                }}
              >
                {activeModal === 'menu' || screen !== 'playing' ? (
                  <span aria-hidden="true" className="leading-none">
                    ×
                  </span>
                ) : (
                  t('player.resumeBtn')
                )}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {activeModal === 'menu' && (
                <div className="flex flex-col" style={{gap: `${Math.round(10 * unit)}px`}}>
                  <button
                    type="button"
                    onClick={onCloseModal}
                    className="flex items-center justify-center gap-2 rounded-xl font-bold text-[#070A14] transition-transform active:scale-[0.99]"
                    style={{
                      backgroundColor: theme.accentColor,
                      padding: `${Math.round(11 * unit)}px ${Math.round(18 * unit)}px`,
                      fontSize: `${Math.round(16 * unit)}px`,
                    }}
                  >
                    <Play className="h-4 w-4" />
                    <span>{t('player.resumeBtn')}</span>
                  </button>

                  {screen === 'playing' && (
                    <button
                      type="button"
                      onClick={() => onOpenModal('save')}
                      className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 font-semibold transition-colors hover:bg-white/10"
                      style={{
                        padding: `${Math.round(10 * unit)}px ${Math.round(18 * unit)}px`,
                        fontSize: `${Math.round(15 * unit)}px`,
                      }}
                    >
                      <Save className="h-4 w-4" />
                      <span>{t('player.saveBtn')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenModal('load')}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 font-semibold transition-colors hover:bg-white/10"
                    style={{
                      padding: `${Math.round(10 * unit)}px ${Math.round(18 * unit)}px`,
                      fontSize: `${Math.round(15 * unit)}px`,
                    }}
                  >
                    <FolderOpen className="h-4 w-4" />
                    <span>{t('player.loadBtn')}</span>
                  </button>

                  {screen === 'playing' && (
                    <button
                      type="button"
                      onClick={() => onOpenModal('history')}
                      className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 font-semibold transition-colors hover:bg-white/10"
                      style={{
                        padding: `${Math.round(10 * unit)}px ${Math.round(18 * unit)}px`,
                        fontSize: `${Math.round(15 * unit)}px`,
                      }}
                    >
                      <History className="h-4 w-4" />
                      <span>{t('player.historyBtn')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenModal('settings')}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 font-semibold transition-colors hover:bg-white/10"
                    style={{
                      padding: `${Math.round(10 * unit)}px ${Math.round(18 * unit)}px`,
                      fontSize: `${Math.round(15 * unit)}px`,
                    }}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>{t('player.settingsTitle')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onRestartGame}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 font-semibold transition-colors hover:bg-white/10"
                    style={{
                      padding: `${Math.round(10 * unit)}px ${Math.round(18 * unit)}px`,
                      fontSize: `${Math.round(15 * unit)}px`,
                    }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t('player.restartBtn')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onReturnToMenu}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 font-semibold transition-colors hover:bg-white/10"
                    style={{
                      padding: `${Math.round(10 * unit)}px ${Math.round(18 * unit)}px`,
                      fontSize: `${Math.round(15 * unit)}px`,
                    }}
                  >
                    <Home className="h-4 w-4" />
                    <span>{t('player.backToMenu')}</span>
                  </button>
                </div>
              )}

              {activeModal === 'history' && (
                <div className="flex flex-col" style={{gap: `${Math.round(10 * unit)}px`}}>
                  {dialogueLog.length === 0 ? (
                    <p
                      className="py-6 text-center opacity-75"
                      style={{fontSize: `${Math.round(15 * unit)}px`}}
                    >
                      {t('player.historyEmpty')}
                    </p>
                  ) : (
                    [...dialogueLog].reverse().map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
                      >
                        <div
                          className="mb-1 font-bold"
                          style={{
                            color: theme.accentColor,
                            fontSize: `${Math.round(13 * unit)}px`,
                          }}
                        >
                          {entry.speaker || t('player.narratorLabel')}
                        </div>
                        <p
                          className="leading-relaxed"
                          style={{fontSize: `${Math.round(15 * unit)}px`}}
                        >
                          {entry.text}
                        </p>
                        {entry.choiceTaken && (
                          <div
                            className="mt-1.5 opacity-80"
                            style={{
                              color: theme.accentColor,
                              fontSize: `${Math.round(13 * unit)}px`,
                            }}
                          >
                            → {t('player.choiceSelectedTag')}: {entry.choiceTaken}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeModal === 'gallery' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {galleryItems.length === 0 ? (
                    <p className="col-span-full py-8 text-center opacity-75">
                      {t('player.galleryEmpty')}
                    </p>
                  ) : (
                    galleryItems.map((item) => (
                      <figure
                        key={item.id}
                        className="overflow-hidden rounded-xl border border-white/15 bg-black/35"
                      >
                        <img
                          src={item.url}
                          alt={item.label}
                          className="aspect-video w-full object-cover"
                        />
                        <figcaption className="truncate px-2.5 py-1.5 font-sans text-xs opacity-85">
                          {item.label}
                        </figcaption>
                      </figure>
                    ))
                  )}
                </div>
              )}

              {(activeModal === 'save' || activeModal === 'load') && (
                <div className="space-y-3">
                  {/* Save toolbar: optional name + Import JSON + storage warning */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2 font-sans">
                    {activeModal === 'save' ? (
                      <input
                        type="text"
                        maxLength={80}
                        value={draftSaveName}
                        onChange={(e) => setDraftSaveName(e.target.value)}
                        placeholder={t('player.saveNamePlaceholder')}
                        className="min-w-[180px] flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none"
                      />
                    ) : (
                      <span className="text-[11px] opacity-75">
                        {t('player.storageNotice')}
                      </span>
                    )}

                    {onImportSaveFile && (
                      <>
                        <input
                          ref={importInputRef}
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onImportSaveFile(f);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => importInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/40 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{t('player.importSaveBtn')}</span>
                        </button>
                      </>
                    )}
                  </div>

                  {activeModal === 'save' && (
                    <p className="font-sans text-[11px] opacity-70">{t('player.storageNotice')}</p>
                  )}

                  {importError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-500/50 bg-rose-950/50 px-3 py-2 font-sans text-xs text-rose-200"
                    >
                      {importError}
                    </div>
                  )}

                  {effectiveOverwriteSlot !== null && (
                    <div
                      role="alertdialog"
                      aria-label={t('player.overwriteTitle')}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-amber-950/45 px-3.5 py-2.5 font-sans"
                    >
                      <div className="text-xs">
                        <strong className="mr-1.5 text-amber-300">
                          {t('player.overwriteTitle')}:
                        </strong>
                        <span>
                          {t('player.overwriteConfirmText', {slot: effectiveOverwriteSlot})}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {pendingImportSave && (
                          <select
                            aria-label={t('player.overwriteTitle')}
                            value={effectiveOverwriteSlot}
                            onChange={(e) => setSelectedImportSlot(Number(e.target.value) || 1)}
                            className="rounded-lg border border-white/25 bg-black/50 px-2 py-1 text-xs text-white focus:border-amber-400 focus:outline-none"
                          >
                            {Array.from({length: VN_SAVE_SLOTS}, (_, i) => i + 1).map((slotNum) => (
                              <option key={slotNum} value={slotNum}>
                                {t('player.slotLabel', {slot: slotNum})}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={handleConfirmOverwrite}
                          className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-[#070A14]"
                        >
                          {t('player.confirmBtn')}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelOverwrite}
                          className="rounded-lg border border-white/20 px-3 py-1 text-xs font-semibold hover:bg-white/10"
                        >
                          {t('player.cancelBtn')}
                        </button>
                      </div>
                    </div>
                  )}

                  <div
                    className="grid grid-cols-1 sm:grid-cols-2"
                    style={{gap: `${Math.round(10 * unit)}px`}}
                  >
                    {autoSaveData && renderSlotCard(VN_AUTO_SAVE_SLOT, true)}
                    {Array.from({length: VN_SAVE_SLOTS}, (_, i) => i + 1).map((slot) =>
                      renderSlotCard(slot, false),
                    )}
                  </div>
                </div>
              )}

              {activeModal === 'settings' && (
                <div className="flex flex-col" style={{gap: `${Math.round(12 * unit)}px`}}>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                    <span style={{fontSize: `${Math.round(16 * unit)}px`, fontWeight: 600}}>
                      {t('player.soundStatusLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className="inline-flex items-center gap-2 rounded-lg border font-semibold transition-colors"
                      style={{
                        borderColor: isMuted ? `${theme.borderColor}88` : theme.accentColor,
                        backgroundColor: isMuted ? 'rgba(0,0,0,0.45)' : theme.accentColor,
                        color: isMuted ? theme.textColor : '#070A14',
                        padding: `${Math.round(7 * unit)}px ${Math.round(14 * unit)}px`,
                        fontSize: `${Math.round(14 * unit)}px`,
                      }}
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                      <span>
                        {isMuted ? t('player.soundOffLabel') : t('player.soundOnLabel')}
                      </span>
                    </button>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <span style={{fontSize: `${Math.round(16 * unit)}px`, fontWeight: 600}}>
                        {t('player.volumeLabel')}
                      </span>
                      <span
                        className="tabular-nums font-semibold"
                        style={{color: theme.accentColor, fontSize: `${Math.round(15 * unit)}px`}}
                      >
                        {isMuted ? '0%' : `${volumePct}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      aria-label={t('player.volumeLabel')}
                      value={isMuted ? 0 : volumePct}
                      onChange={(e) => onChangeVolume(Number(e.target.value))}
                      className="touch-none w-full cursor-pointer"
                      style={{accentColor: theme.accentColor}}
                    />
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                    <div
                      className="mb-2.5 font-semibold"
                      style={{fontSize: `${Math.round(16 * unit)}px`}}
                    >
                      {t('player.textSpeedLabel')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {SPEED_OPTIONS.map((opt) => {
                        const isActive = textSpeedPreset === opt.preset;
                        return (
                          <button
                            key={opt.preset}
                            type="button"
                            onClick={() => onSelectTextSpeedPreset(opt.preset)}
                            className="rounded-lg border font-medium transition-colors"
                            style={{
                              padding: `${Math.round(6 * unit)}px ${Math.round(12 * unit)}px`,
                              fontSize: `${Math.round(13 * unit)}px`,
                              borderColor: isActive
                                ? theme.accentColor
                                : 'rgba(255,255,255,0.2)',
                              backgroundColor: isActive
                                ? theme.accentColor
                                : 'rgba(0,0,0,0.35)',
                              color: isActive ? '#070A14' : theme.textColor,
                            }}
                          >
                            {t(opt.labelKey)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import {memo, useEffect, useRef, useState} from 'react';
import {Pause, Play, Volume2, VolumeX} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import {AssetMeta} from '../../types/project';

interface PreviewAudioBarProps {
  activeMusicUrl?: string;
  activeMusicMeta?: AssetMeta;
  sourceLabel: string;
  previewMode: 'theme' | 'menu' | 'scene';
  isMuted: boolean;
  volumePct: number;
  onSetMuted: (nextMuted: boolean) => void;
  onSetVolume: (nextVol: number) => void;
}

function formatAudioSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const PreviewAudioBar = memo(function PreviewAudioBar({
  activeMusicUrl,
  activeMusicMeta,
  sourceLabel,
  previewMode,
  isMuted,
  volumePct,
  onSetMuted,
  onSetVolume,
}: PreviewAudioBarProps) {
  const {t} = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const volumeNormalized = Math.max(0, Math.min(1, volumePct / 100));

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioTime(0);
    setAudioDuration(0);
    setAudioError(null);
  }, [activeMusicUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    audio.volume = volumeNormalized;
  }, [isMuted, volumeNormalized, activeMusicUrl]);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    };
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !activeMusicUrl) return;

    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      audio.muted = isMuted;
      audio.volume = volumeNormalized;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError(t('preview.audioError'));
    }
  };

  const handleMuteToggle = () => {
    const nextMuted = !isMuted;
    onSetMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    onSetVolume(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped / 100;
      audioRef.current.muted = clamped === 0;
    }
  };

  return (
    <div className="mt-3.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
      {activeMusicUrl && (
        <audio
          ref={audioRef}
          src={activeMusicUrl}
          preload="metadata"
          loop
          onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
          onEnded={() => setIsPlaying(false)}
          onError={() => {
            setIsPlaying(false);
            setAudioError(t('preview.audioError'));
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            disabled={!activeMusicUrl}
            onClick={togglePlay}
            aria-label={isPlaying ? t('preview.pauseMusicAria') : t('preview.playMusicAria')}
            className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
              activeMusicUrl
                ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)] hover:bg-[var(--ui-accent-hover)]'
                : 'cursor-not-allowed border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-subtle)]'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>{t('preview.pauseMusic')}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>{t('preview.playMusic')}</span>
              </>
            )}
          </button>

          <div className="min-w-0">
            <div className="truncate text-xs font-medium text-[var(--ui-text)]">
              {activeMusicMeta
                ? activeMusicMeta.fileName
                : previewMode === 'scene'
                  ? sourceLabel
                  : t('preview.noMenuMusic')}
            </div>
            <div className="text-[11px] text-[var(--ui-text-muted)] tabular-nums">
              {activeMusicUrl
                ? `${formatAudioSec(audioTime)} / ${formatAudioSec(audioDuration)} · ${sourceLabel || t('preview.loopActive')}`
                : previewMode === 'scene'
                  ? t('preview.sceneAudioHint')
                  : t('preview.menuAudioHint')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            aria-label={t('preview.volumeLabel')}
            value={isMuted ? 0 : volumePct}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="touch-none hidden h-1.5 w-20 cursor-pointer accent-[var(--ui-accent)] sm:block"
          />
          <span className="font-studio-mono hidden text-[11px] text-[var(--ui-text-muted)] tabular-nums sm:inline">
            {isMuted ? '0%' : `${volumePct}%`}
          </span>
          <button
            type="button"
            onClick={handleMuteToggle}
            aria-label={isMuted ? t('preview.unmuteAria') : t('preview.muteAria')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {audioError && <p className="mt-2 text-xs text-[var(--ui-danger-text)]">{audioError}</p>}
    </div>
  );
});

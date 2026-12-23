import {useState} from 'react';
import {Globe, Smartphone, Sparkles, Wifi} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import type {AppIdentityMetadata} from '../../types/project';
import {
  DEFAULT_APP_BACKGROUND_COLOR,
  DEFAULT_APP_THEME_COLOR,
  normalizeAppHexColor,
  pickReadableForeground,
} from '../../utils/appIdentity';

interface AppIdentityPreviewsProps {
  identity: AppIdentityMetadata;
  assetUrls: Record<string, string>;
  fallbackTitle: string;
}

export function AppIdentityPreviews({
  identity,
  assetUrls,
  fallbackTitle,
}: AppIdentityPreviewsProps) {
  const {t} = useI18n();
  const [showSafeZone, setShowSafeZone] = useState(true);

  const displayName = identity.appName.trim() || fallbackTitle.trim() || 'TaleBound Game';
  const shortLabel = identity.shortName.trim() || displayName.slice(0, 12);
  const authorLabel = identity.author.trim();
  const themeColor = normalizeAppHexColor(identity.themeColor, DEFAULT_APP_THEME_COLOR);
  const bgColor = normalizeAppHexColor(identity.backgroundColor, DEFAULT_APP_BACKGROUND_COLOR);
  const splashFg = pickReadableForeground(bgColor);

  const resolveUrl = (...ids: Array<string | null | undefined>): string | undefined => {
    for (const id of ids) {
      if (id && assetUrls[id]) return assetUrls[id];
    }
    return undefined;
  };

  const faviconUrl = resolveUrl(
    identity.icons.favicon16,
    identity.icons.favicon32,
    identity.icons.favicon,
    identity.icons.icon192,
    identity.originalSourceAssetId,
  );
  const appleUrl = resolveUrl(
    identity.icons.appleTouchIcon,
    identity.icons.icon192,
    identity.icons.icon512,
    identity.originalSourceAssetId,
  );
  const androidUrl = resolveUrl(
    identity.icons.icon192,
    identity.icons.icon512,
    identity.icons.maskableIcon,
    identity.originalSourceAssetId,
  );
  const maskableUrl = resolveUrl(
    identity.icons.maskableIcon,
    identity.icons.icon512,
    identity.icons.icon192,
    identity.originalSourceAssetId,
  );
  const splashImageUrl = resolveUrl(identity.icons.splashImage);
  const splashIconUrl = resolveUrl(
    identity.icons.icon512,
    identity.icons.icon192,
    identity.originalSourceAssetId,
  );

  const initialGlyph = displayName.slice(0, 1).toUpperCase();

  const renderFallbackIcon = (className: string, rounded = 'rounded-xl') => (
    <div
      style={{backgroundColor: themeColor, color: pickReadableForeground(themeColor)}}
      className={`flex items-center justify-center font-display font-bold ${rounded} ${className}`}
    >
      {initialGlyph}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Row 1: Browser Tab + Mobile Home Screen */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Browser Tab Preview */}
        <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
            <Globe className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('appIdentity.previewBrowserTab')}</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-[var(--ui-border)] bg-[#0f172a]">
            {/* Tab Strip */}
            <div className="flex items-end gap-2 bg-[#1e293b] px-2 pt-2">
              <div className="flex min-w-0 max-w-[230px] items-center gap-2 rounded-t-lg bg-[#0f172a] px-3 py-1.5 text-xs text-slate-100">
                {faviconUrl ? (
                  <img
                    src={faviconUrl}
                    alt=""
                    className="h-4 w-4 shrink-0 rounded-sm object-cover"
                  />
                ) : (
                  renderFallbackIcon('h-4 w-4 text-[10px]', 'rounded-sm')
                )}
                <span className="truncate font-medium">{displayName}</span>
                <span className="ms-1 text-[10px] text-slate-400">×</span>
              </div>
              <div className="flex items-center gap-1 rounded-t-lg px-2 py-1.5 text-[11px] text-slate-400">
                <span>+</span>
              </div>
            </div>
            {/* Address Bar */}
            <div className="flex items-center gap-2 border-t border-slate-800 px-3 py-2 text-[11px] text-slate-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{backgroundColor: themeColor}}
                aria-hidden="true"
              />
              <span className="font-studio-mono truncate opacity-80">
                example.app/{shortLabel.toLowerCase().replace(/\s+/g, '-')}
              </span>
            </div>
            <div
              className="h-1.5 w-full"
              style={{backgroundColor: themeColor}}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Mobile Home Screen Preview */}
        <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
            <Smartphone className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('appIdentity.previewMobileHome')}</span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--ui-border)] bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-4">
            <div className="flex items-center gap-6">
              {/* Neighbor placeholder icons */}
              <div className="flex flex-col items-center gap-1.5 opacity-35">
                <div className="h-12 w-12 rounded-[14px] bg-slate-700" />
                <span className="text-[10px] text-slate-400">Notes</span>
              </div>

              {/* Active Game Icon */}
              <div className="flex flex-col items-center gap-1.5">
                {appleUrl ? (
                  <img
                    src={appleUrl}
                    alt={shortLabel}
                    className="h-14 w-14 rounded-[14px] border border-white/15 object-cover shadow-lg"
                    style={{backgroundColor: bgColor}}
                  />
                ) : (
                  renderFallbackIcon('h-14 w-14 text-lg shadow-lg', 'rounded-[14px]')
                )}
                <span className="max-w-[76px] truncate text-[11px] font-medium text-white">
                  {shortLabel}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1.5 opacity-35">
                <div className="h-12 w-12 rounded-[14px] bg-slate-700" />
                <span className="text-[10px] text-slate-400">Camera</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Android Icon + Splash Screen */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Android Launcher Icon Preview */}
        <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('appIdentity.previewAndroidIcon')}</span>
          </div>
          <div className="flex items-center justify-around rounded-lg border border-[var(--ui-border)] bg-slate-900 p-5">
            <div className="flex flex-col items-center gap-2">
              {androidUrl ? (
                <img
                  src={androidUrl}
                  alt={shortLabel}
                  className="h-16 w-16 rounded-full border border-white/15 object-cover shadow-lg"
                  style={{backgroundColor: bgColor}}
                />
              ) : (
                renderFallbackIcon('h-16 w-16 text-xl shadow-lg', 'rounded-full')
              )}
              <span className="max-w-[84px] truncate text-[11px] font-medium text-slate-100">
                {shortLabel}
              </span>
            </div>
            <div className="flex flex-col items-center gap-2">
              {androidUrl ? (
                <img
                  src={androidUrl}
                  alt={shortLabel}
                  className="h-16 w-16 rounded-[18px] border border-white/15 object-cover shadow-lg"
                  style={{backgroundColor: bgColor}}
                />
              ) : (
                renderFallbackIcon('h-16 w-16 text-xl shadow-lg', 'rounded-[18px]')
              )}
              <span className="max-w-[84px] truncate text-[11px] font-medium text-slate-100">
                {shortLabel}
              </span>
            </div>
          </div>
        </div>

        {/* PWA Splash Screen Preview */}
        <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
            <Wifi className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('appIdentity.previewSplash')}</span>
          </div>
          <div className="flex justify-center">
            <div
              style={{backgroundColor: bgColor, color: splashFg}}
              className="relative flex h-56 w-36 flex-col items-center justify-center overflow-hidden rounded-[20px] border-4 border-slate-800 shadow-xl"
            >
              {splashImageUrl && (
                <img
                  src={splashImageUrl}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-85"
                />
              )}
              <div
                className="relative z-10 flex flex-col items-center gap-2 px-2 text-center"
                style={splashImageUrl ? {textShadow: '0 2px 10px rgba(0,0,0,0.75)'} : undefined}
              >
                {!splashImageUrl && (
                  splashIconUrl ? (
                    <img
                      src={splashIconUrl}
                      alt={displayName}
                      className="h-14 w-14 rounded-2xl object-cover shadow-md"
                    />
                  ) : (
                    renderFallbackIcon('h-14 w-14 text-lg shadow-md', 'rounded-2xl')
                  )
                )}
                <div className="max-w-[120px] truncate text-xs font-bold">{displayName}</div>
                {authorLabel && (
                  <div className="max-w-[116px] truncate text-[9px] opacity-80">{authorLabel}</div>
                )}
              </div>
              <div className="absolute inset-x-5 bottom-4 z-10 h-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full w-2/3 rounded-full"
                  style={{backgroundColor: themeColor}}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Maskable Icon Shapes */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--ui-text)]">
            {t('appIdentity.previewMaskable')}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[var(--ui-text-muted)]">
            <input
              type="checkbox"
              checked={showSafeZone}
              onChange={(e) => setShowSafeZone(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
            />
            <span>{t('appIdentity.previewSafeZoneToggle')}</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {id: 'circle', label: t('appIdentity.maskCircle'), radiusClass: 'rounded-full'},
            {id: 'squircle', label: t('appIdentity.maskSquircle'), radiusClass: 'rounded-[34%]'},
            {id: 'rounded', label: t('appIdentity.maskRounded'), radiusClass: 'rounded-[18%]'},
            {
              id: 'teardrop',
              label: t('appIdentity.maskTeardrop'),
              radiusClass: 'rounded-tl-full rounded-tr-full rounded-bl-full rounded-br-[12%]',
            },
          ].map((shape) => (
            <div key={shape.id} className="flex flex-col items-center gap-2">
              <div
                style={{backgroundColor: bgColor}}
                className={`relative h-16 w-16 overflow-hidden border border-[var(--ui-border-strong)] shadow-sm ${shape.radiusClass}`}
              >
                {maskableUrl ? (
                  <img
                    src={maskableUrl}
                    alt={shape.label}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  renderFallbackIcon('h-full w-full text-lg', shape.radiusClass)
                )}
                {showSafeZone && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/90 ring-1 ring-black/60"
                  />
                )}
              </div>
              <span className="text-[11px] text-[var(--ui-text-muted)]">{shape.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Multi-Size Strip */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
        <div className="mb-3 text-xs font-semibold text-[var(--ui-text)]">
          {t('appIdentity.previewSizesStrip')}
        </div>
        <div className="flex flex-wrap items-end gap-5">
          {[
            {size: 16, url: resolveUrl(identity.icons.favicon16, identity.icons.favicon, identity.originalSourceAssetId)},
            {size: 32, url: resolveUrl(identity.icons.favicon32, identity.icons.favicon, identity.originalSourceAssetId)},
            {size: 48, url: resolveUrl(identity.icons.favicon48, identity.icons.favicon, identity.originalSourceAssetId)},
            {size: 64, url: resolveUrl(identity.icons.icon192, identity.icons.favicon, identity.originalSourceAssetId)},
            {size: 80, url: resolveUrl(identity.icons.appleTouchIcon, identity.icons.icon192, identity.originalSourceAssetId)},
          ].map((entry) => (
            <div key={entry.size} className="flex flex-col items-center gap-1.5">
              {entry.url ? (
                <img
                  src={entry.url}
                  alt={`${entry.size}px`}
                  width={entry.size}
                  height={entry.size}
                  style={{width: entry.size, height: entry.size, backgroundColor: bgColor}}
                  className="rounded border border-[var(--ui-border)] object-cover"
                />
              ) : (
                <div
                  style={{
                    width: entry.size,
                    height: entry.size,
                    backgroundColor: themeColor,
                  }}
                  className="rounded border border-[var(--ui-border)]"
                />
              )}
              <span className="font-studio-mono text-[10px] text-[var(--ui-text-muted)] tabular-nums">
                {entry.size}px
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

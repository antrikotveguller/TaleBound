import {Component, ErrorInfo, ReactNode} from 'react';
import {AlertTriangle, RefreshCw, RotateCcw, Trash2} from 'lucide-react';
import {
  getInitialUiLanguage,
  isValidUiLanguage,
  resolveCoreUiFallback,
} from '../i18n/languageDetection';
import {CoreUiLanguageCode} from '../types/project';
import {isChunkLoadError} from '../utils/lazyWithRetry';
import {unregisterTaleBoundServiceWorkers} from '../utils/swRegistration';

interface ErrorCopy {
  rootTitle: string;
  panelTitle: string;
  description: string;
  chunkDescription: string;
  unknownError: string;
  retryBtn: string;
  reloadBtn: string;
  clearCacheBtn: string;
  clearingCacheBtn: string;
}

type ErrorCopyLang = CoreUiLanguageCode | 'az';

const ERROR_COPY: Record<ErrorCopyLang, ErrorCopy> = {
  az: {
    rootTitle: 'Tətbiqdə gözlənilməz xəta baş verdi',
    panelTitle: 'Bu bölmə yüklənərkən xəta yarandı',
    description:
      'Digər iş sahənizə təsir etmədi. Bu bölməni yenidən yükləməyə cəhd edə və ya səhifəni yeniləyə bilərsiniz.',
    chunkDescription:
      'Tətbiqin yeni versiyası yayımlanmış və ya bağlantı kəsilmiş ola bilər. Layihələriniz IndexedDB-də qorunur; cari versiya üçün səhifəni yeniləyin.',
    unknownError: 'Naməlum icra zamanı xətası.',
    retryBtn: 'Yenidən Cəhd Et',
    reloadBtn: 'Səhifəni Yenilə',
    clearCacheBtn: 'Keşi Təmizlə və Yenilə',
    clearingCacheBtn: 'Keş təmizlənir…',
  },
  tr: {
    rootTitle: 'Uygulamada beklenmeyen bir hata oluştu',
    panelTitle: 'Bu bölüm yüklenirken bir hata oluştu',
    description:
      'Diğer çalışma alanınız etkilenmedi. Bu bölümü yeniden yüklemeyi deneyebilir veya sayfayı yenileyebilirsiniz.',
    chunkDescription:
      'Uygulamanın yeni bir sürümü yayınlanmış veya bağlantı kesilmiş olabilir. Projeleriniz IndexedDB’de korunur; güncel sürüm için sayfayı yenileyin.',
    unknownError: 'Bilinmeyen çalışma zamanı hatası.',
    retryBtn: 'Yeniden Dene',
    reloadBtn: 'Sayfayı Yenile',
    clearCacheBtn: 'Önbelleği Temizle ve Yenile',
    clearingCacheBtn: 'Önbellek temizleniyor…',
  },
  en: {
    rootTitle: 'An unexpected application error occurred',
    panelTitle: 'Something went wrong in this section',
    description:
      'Your rest of the workspace is safe. You can try rendering this section again or reload the page.',
    chunkDescription:
      'A newer version of TaleBound may have been deployed or your connection dropped. Your projects remain safe in IndexedDB; reload the page to continue.',
    unknownError: 'Unknown runtime error.',
    retryBtn: 'Try Again',
    reloadBtn: 'Reload Page',
    clearCacheBtn: 'Clear Cache & Reload',
    clearingCacheBtn: 'Clearing cache…',
  },
  es: {
    rootTitle: 'Ocurrió un error inesperado en la aplicación',
    panelTitle: 'Hubo un problema al mostrar esta sección',
    description:
      'El resto de tu proyecto sigue intacto. Puedes reintentar cargar esta sección o recargar la página.',
    chunkDescription:
      'Es posible que haya una nueva versión disponible o se haya perdido la conexión. Tus proyectos siguen seguros en IndexedDB; recarga la página para continuar.',
    unknownError: 'Error desconocido en tiempo de ejecución.',
    retryBtn: 'Reintentar',
    reloadBtn: 'Recargar Página',
    clearCacheBtn: 'Limpiar Caché y Recargar',
    clearingCacheBtn: 'Limpiando caché…',
  },
  ja: {
    rootTitle: 'アプリケーションで予期しないエラーが発生しました',
    panelTitle: 'このセクションの表示中にエラーが発生しました',
    description:
      '他の作業領域は保護されています。このセクションを再試行するか、ページを再読み込みしてください。',
    chunkDescription:
      '新しいバージョンが公開されたか、接続が中断された可能性があります。プロジェクトは IndexedDB に保持されています。続行するにはページを再読み込みしてください。',
    unknownError: '不明なランタイムエラーです。',
    retryBtn: '再試行',
    reloadBtn: 'ページを再読み込み',
    clearCacheBtn: 'キャッシュを削除して再読み込み',
    clearingCacheBtn: 'キャッシュを削除中…',
  },
  fr: {
    rootTitle: 'Une erreur inattendue est survenue',
    panelTitle: 'Un problème est survenu dans cette section',
    description:
      'Le reste de votre espace de travail reste intact. Vous pouvez réessayer ou recharger la page.',
    chunkDescription:
      'Une nouvelle version a peut-être été déployée ou la connexion a été interrompue. Vos projets restent protégés dans IndexedDB ; rechargez la page pour continuer.',
    unknownError: 'Erreur d’exécution inconnue.',
    retryBtn: 'Réessayer',
    reloadBtn: 'Recharger la page',
    clearCacheBtn: 'Vider le cache et recharger',
    clearingCacheBtn: 'Nettoyage du cache…',
  },
  ru: {
    rootTitle: 'В приложении произошла непредвиденная ошибка',
    panelTitle: 'Не удалось загрузить этот раздел',
    description:
      'Остальная часть рабочего пространства не затронута. Попробуйте загрузить этот раздел снова или обновите страницу.',
    chunkDescription:
      'Возможно, вышла новая версия TaleBound или прервалось соединение. Ваши проекты сохранены в IndexedDB; обновите страницу, чтобы продолжить.',
    unknownError: 'Неизвестная ошибка выполнения.',
    retryBtn: 'Повторить',
    reloadBtn: 'Обновить страницу',
    clearCacheBtn: 'Очистить кэш и обновить',
    clearingCacheBtn: 'Очистка кэша…',
  },
};

function resolveActiveErrorLang(): ErrorCopyLang {
  try {
    if (typeof document !== 'undefined') {
      const attrLang = document.documentElement.lang?.trim().toLowerCase();
      if (attrLang === 'az') return 'az';
      if (isValidUiLanguage(attrLang)) {
        return resolveCoreUiFallback(attrLang);
      }
    }
    const initial = getInitialUiLanguage();
    if (initial === 'az') return 'az';
    return resolveCoreUiFallback(initial);
  } catch {
    return 'en';
  }
}

export interface ErrorBoundaryFallbackProps {
  error: Error;
  reset: () => void;
}

export interface ErrorBoundaryProps {
  children: ReactNode;
  scopeLabel?: string;
  compact?: boolean;
  fullScreen?: boolean;
  resetKeys?: ReadonlyArray<unknown>;
  fallback?: ReactNode | ((ctx: ErrorBoundaryFallbackProps) => ReactNode);
  onReset?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
  isClearingCache: boolean;
}

function areResetKeysEqual(
  prevKeys: ReadonlyArray<unknown> | undefined,
  nextKeys: ReadonlyArray<unknown> | undefined,
): boolean {
  if (prevKeys === nextKeys) return true;
  if (!prevKeys || !nextKeys || prevKeys.length !== nextKeys.length) return false;
  for (let i = 0; i < prevKeys.length; i += 1) {
    if (!Object.is(prevKeys[i], nextKeys[i])) return false;
  }
  return true;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    error: null,
    isClearingCache: false,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {error, isClearingCache: false};
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const scope = this.props.scopeLabel ?? 'Root';
    console.error('[TaleBound ErrorBoundary]', scope, error, info.componentStack);
  }

  componentDidUpdate(prevProps: Readonly<ErrorBoundaryProps>): void {
    if (this.state.error && !areResetKeysEqual(prevProps.resetKeys, this.props.resetKeys)) {
      this.setState({error: null, isClearingCache: false});
    }
  }

  private handleReset = (): void => {
    this.setState({error: null, isClearingCache: false});
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleClearCacheAndReload = async (): Promise<void> => {
    this.setState({isClearingCache: true});
    try {
      if (typeof window !== 'undefined' && window.__TALEBOUND_BOOT__?.clearCachesAndReload) {
        await window.__TALEBOUND_BOOT__.clearCachesAndReload();
        return;
      }
      await unregisterTaleBoundServiceWorkers(import.meta.env.BASE_URL || '/');
      if (typeof caches !== 'undefined' && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith('talebound-'))
            .map((k) => caches.delete(k).catch(() => false)),
        );
      }
    } catch (err) {
      console.error('[TaleBound ErrorBoundary] Cache clear failed:', err);
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): ReactNode {
    const {error} = this.state;
    if (!error) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback({error, reset: this.handleReset})
        : this.props.fallback;
    }

    const lang = resolveActiveErrorLang();
    const copy = ERROR_COPY[lang] ?? ERROR_COPY.en;
    const isChunkError = isChunkLoadError(error);
    const rawMessage = error.message?.trim() || copy.unknownError;
    const message = rawMessage.length > 240 ? `${rawMessage.slice(0, 240)}…` : rawMessage;

    const card = (
      <div
        role="alert"
        className={`rounded-xl border border-[var(--ui-danger-border,#ef4444)] bg-[var(--ui-surface,#111827)] text-[var(--ui-text,#f8fafc)] ${
          this.props.compact ? 'p-4' : 'p-6 sm:p-7'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-danger-soft,rgba(239,68,68,0.14))] text-[var(--ui-danger-text,#fca5a5)]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-bold">
                {this.props.fullScreen ? copy.rootTitle : copy.panelTitle}
              </h2>
              {this.props.scopeLabel && (
                <span className="rounded border border-[var(--ui-border,#334155)] bg-[var(--ui-surface-2,#1e293b)] px-2 py-0.5 text-[11px] font-medium text-[var(--ui-text-muted,#94a3b8)]">
                  {this.props.scopeLabel}
                </span>
              )}
            </div>

            <p className="text-xs leading-relaxed text-[var(--ui-text-muted,#94a3b8)]">
              {isChunkError ? copy.chunkDescription : copy.description}
            </p>

            <div className="break-words rounded-lg border border-[var(--ui-border,#334155)] bg-[var(--ui-surface-2,#1e293b)] px-3 py-2 font-mono text-[11px] text-[var(--ui-text-subtle,#cbd5e1)]">
              {message}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent,#38bdf8)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ui-accent-text,#082f49)] transition-colors hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.retryBtn}</span>
              </button>

              {(this.props.fullScreen || isChunkError) && (
                <>
                  <button
                    type="button"
                    onClick={this.handleReload}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border,#334155)] bg-[var(--ui-surface-2,#1e293b)] px-3.5 py-1.5 text-xs font-medium text-[var(--ui-text,#f8fafc)] transition-colors hover:opacity-90"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.reloadBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={this.state.isClearingCache}
                    onClick={() => void this.handleClearCacheAndReload()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-danger-border,#ef4444)] bg-[var(--ui-danger-soft,rgba(239,68,68,0.14))] px-3.5 py-1.5 text-xs font-medium text-[var(--ui-danger-text,#fca5a5)] transition-colors hover:opacity-90 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{this.state.isClearingCache ? copy.clearingCacheBtn : copy.clearCacheBtn}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );

    if (this.props.fullScreen) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--ui-bg,#090d16)] p-6">
          <div className="w-full max-w-lg">{card}</div>
        </div>
      );
    }

    return card;
  }
}

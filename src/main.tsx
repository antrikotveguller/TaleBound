import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import {getInitialUiLanguage} from './i18n/languageDetection.ts';
import {ensureLocaleLoaded} from './i18n/runtime.ts';
import './index.css';

declare global {
  interface Window {
    __TALEBOUND_BOOT__?: {
      markOk: () => void;
      reportError: (err: unknown) => void;
      clearCachesAndReload: () => Promise<void>;
    };
  }
}

async function bootstrap() {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root mount element (#root) was not found in document.');
  }

  const initialLang = getInitialUiLanguage();
  if (initialLang !== 'tr') {
    await Promise.race([
      ensureLocaleLoaded(initialLang),
      new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  }

  createRoot(rootEl).render(
    <ErrorBoundary fullScreen scopeLabel="TaleBound">
      <App />
    </ErrorBoundary>,
  );
}

bootstrap().catch((err) => {
  console.error('[TaleBound Main] Fatal startup error:', err);
  window.__TALEBOUND_BOOT__?.reportError(err);
});

import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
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

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root mount element (#root) was not found in document.');
  }
  createRoot(rootEl).render(
    <ErrorBoundary fullScreen scopeLabel="TaleBound">
      <App />
    </ErrorBoundary>,
  );
} catch (err) {
  console.error('[TaleBound Main] Fatal startup error:', err);
  window.__TALEBOUND_BOOT__?.reportError(err);
}

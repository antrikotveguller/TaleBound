// @vitest-environment jsdom
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {ErrorBoundary} from './ErrorBoundary';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

function ProblemChild({shouldThrow, message}: {shouldThrow: boolean; message?: string}) {
  if (shouldThrow) {
    throw new Error(message ?? 'Simulated render boom');
  }
  return <div data-testid="healthy">Recovered content</div>;
}

describe('ErrorBoundary fallback and recovery', () => {
  let container: HTMLDivElement;
  let root: Root;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    document.documentElement.lang = 'en';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    consoleErrorSpy.mockRestore();
  });

  it('catches render errors and displays localized alert fallback', () => {
    document.documentElement.lang = 'tr';

    act(() => {
      root.render(
        <ErrorBoundary scopeLabel="Preview">
          <ProblemChild shouldThrow message="Sahne çöktü" />
        </ErrorBoundary>,
      );
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain('Bu bölüm yüklenirken bir hata oluştu');
    expect(alert?.textContent).toContain('Preview');
    expect(alert?.textContent).toContain('Sahne çöktü');
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('recovers when retry button is clicked and invokes onReset', () => {
    const onReset = vi.fn();
    let shouldThrow = true;

    const renderTree = () => {
      act(() => {
        root.render(
          <ErrorBoundary onReset={onReset}>
            <ProblemChild shouldThrow={shouldThrow} />
          </ErrorBoundary>,
        );
      });
    };

    renderTree();
    expect(container.querySelector('[role="alert"]')).not.toBeNull();

    shouldThrow = false;
    const retryBtn = container.querySelector('button');
    expect(retryBtn).not.toBeNull();
    expect(retryBtn?.textContent).toContain('Try Again');

    act(() => {
      retryBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      renderTree();
    });

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('[data-testid="healthy"]')?.textContent).toBe(
      'Recovered content',
    );
  });

  it('clears error state automatically when resetKeys change', () => {
    act(() => {
      root.render(
        <ErrorBoundary resetKeys={['scene-1']}>
          <ProblemChild shouldThrow message="Broken scene 1" />
        </ErrorBoundary>,
      );
    });

    expect(container.querySelector('[role="alert"]')).not.toBeNull();

    act(() => {
      root.render(
        <ErrorBoundary resetKeys={['scene-2']}>
          <ProblemChild shouldThrow={false} />
        </ErrorBoundary>,
      );
    });

    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('[data-testid="healthy"]')?.textContent).toBe(
      'Recovered content',
    );
  });

  it('truncates excessively long error messages to prevent UI flooding', () => {
    const longMsg = 'X'.repeat(500);
    act(() => {
      root.render(
        <ErrorBoundary scopeLabel="Player">
          <ProblemChild shouldThrow message={longMsg} />
        </ErrorBoundary>,
      );
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain('X'.repeat(240) + '…');
    expect(alert?.textContent).not.toContain('X'.repeat(241));
  });

  it('public/boot-guard.js logs fatal boot errors and renders visible recovery UI instead of a white screen', () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), 'public/boot-guard.js'), 'utf8');
    const rootEl = document.createElement('div');
    rootEl.id = 'root';
    document.body.appendChild(rootEl);
    document.documentElement.lang = 'tr';

    try {
      vm.runInNewContext(source, {
        window,
        document,
        navigator,
        URL,
        console,
      });

      const winWithBoot = window as unknown as {
        __TALEBOUND_BOOT__?: {
          reportError: (err: unknown) => void;
          markOk: () => void;
        };
      };
      expect(winWithBoot.__TALEBOUND_BOOT__).toBeDefined();

      winWithBoot.__TALEBOUND_BOOT__?.reportError(
        new Error('Failed to fetch ./assets/index-dead.js'),
      );

      const alert = rootEl.querySelector('[role="alert"]');
      expect(alert).not.toBeNull();
      expect(alert?.textContent).toContain('TaleBound Yüklenemedi');
      expect(alert?.textContent).toContain('Failed to fetch ./assets/index-dead.js');
      const buttons = Array.from(alert?.querySelectorAll('button') ?? []).map((b) => b.textContent);
      expect(buttons).toContain('Yeniden Dene');
      expect(buttons).toContain('Önbelleği Temizle ve Yeniden Yükle');
      expect(consoleErrorSpy).toHaveBeenCalled();

      winWithBoot.__TALEBOUND_BOOT__?.markOk();
    } finally {
      rootEl.remove();
    }
  });
});

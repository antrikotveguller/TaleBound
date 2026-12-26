// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DEFAULT_VISUAL_EFFECT} from '../utils/ditherCatalog';

const getOrComputeMock = vi.fn();
const peekMock = vi.fn();

vi.mock('../utils/ditherCache', () => ({
  getOrComputeProcessedVisualUrl: (...args: unknown[]) => getOrComputeMock(...args),
  peekProcessedVisualUrl: (...args: unknown[]) => peekMock(...args),
}));

import {useProcessedVisual} from './useProcessedVisual';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('useProcessedVisual cache hit and dep stability', () => {
  let container: HTMLDivElement;
  let root: Root;
  let latestResult: ReturnType<typeof useProcessedVisual> | null = null;

  beforeEach(() => {
    getOrComputeMock.mockReset();
    peekMock.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    latestResult = null;
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('resolves synchronously from peekProcessedVisualUrl without async recomputation', async () => {
    peekMock.mockReturnValue('blob:cached/processed');

    function Harness({effect}: {effect: typeof DEFAULT_VISUAL_EFFECT}) {
      latestResult = useProcessedVisual({
        assetId: 'asset_1',
        rawUrl: 'blob:raw/1',
        effect,
      });
      return null;
    }

    await act(async () => {
      root.render(<Harness effect={{...DEFAULT_VISUAL_EFFECT, pixelSize: 3}} />);
    });

    expect(latestResult?.resolvedUrl).toBe('blob:cached/processed');
    expect(latestResult?.isProcessing).toBe(false);
    expect(getOrComputeMock).not.toHaveBeenCalled();
  });

  it('does not re-run computation when effect object reference changes with identical values', async () => {
    peekMock.mockReturnValue(undefined);
    getOrComputeMock.mockResolvedValue('blob:computed/1');

    function Harness({effect}: {effect: typeof DEFAULT_VISUAL_EFFECT}) {
      latestResult = useProcessedVisual({
        assetId: 'asset_2',
        rawUrl: 'blob:raw/2',
        effect,
      });
      return null;
    }

    await act(async () => {
      root.render(<Harness effect={{...DEFAULT_VISUAL_EFFECT, pixelSize: 4}} />);
    });
    expect(getOrComputeMock).toHaveBeenCalledTimes(1);
    expect(latestResult?.resolvedUrl).toBe('blob:computed/1');

    // Re-render with a newly allocated but value-identical effect object
    await act(async () => {
      root.render(<Harness effect={{...DEFAULT_VISUAL_EFFECT, pixelSize: 4}} />);
    });
    expect(getOrComputeMock).toHaveBeenCalledTimes(1);
  });
});

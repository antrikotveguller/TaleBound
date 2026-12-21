// @vitest-environment jsdom
import {act, useRef} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../../data/genreTemplates';
import type {AssetRecord, TaleboundProject} from '../../types/project';

const getAssetMock = vi.fn<(id: string) => Promise<AssetRecord | null>>();

vi.mock('../../db/indexedDb', () => ({
  getAsset: (id: string) => getAssetMock(id),
}));

import {useAssetUrlCache} from './useAssetUrlCache';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

type CacheApi = ReturnType<typeof useAssetUrlCache>;

function makeRecord(assetId: string, byteSize = 1024): AssetRecord {
  const blob = new Blob([new Uint8Array(Math.min(byteSize, 16))], {type: 'image/png'});
  Object.defineProperty(blob, 'size', {value: byteSize});
  return {
    assetId,
    kind: 'image',
    fileName: `${assetId}.png`,
    mimeType: 'image/png',
    size: byteSize,
    contentHash: `hash_${assetId}`,
    createdAt: Date.now(),
    blob,
  };
}

describe('useAssetUrlCache lifecycle, byte budget, pinning, and race protection', () => {
  let container: HTMLDivElement;
  let root: Root;
  let latestApi: CacheApi | null = null;
  let urlSeq = 0;
  let createdUrls: string[] = [];
  let revokedUrls: string[] = [];

  beforeEach(() => {
    urlSeq = 0;
    createdUrls = [];
    revokedUrls = [];
    getAssetMock.mockReset();
    URL.createObjectURL = vi.fn(() => {
      const u = `blob:mock/${++urlSeq}`;
      createdUrls.push(u);
      return u;
    });
    URL.revokeObjectURL = vi.fn((u: string) => {
      revokedUrls.push(u);
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    latestApi = null;
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  function mountWithProject(_initialProject: TaleboundProject | null) {
    function Harness({project}: {project: TaleboundProject | null}) {
      const mountedRef = useRef(true);
      latestApi = useAssetUrlCache({project, mountedRef});
      return null;
    }

    return {
      render: async (project: TaleboundProject | null) => {
        await act(async () => {
          root.render(<Harness project={project} />);
        });
      },
    };
  }

  it('evicts oldest unpinned URLs when byte budget (160 MB) is exceeded before 48 count limit', async () => {
    const fiftyMb = 50 * 1024 * 1024;
    getAssetMock.mockImplementation(async (id) => makeRecord(id, fiftyMb));

    const harness = mountWithProject(null);
    await harness.render(null);

    await act(async () => {
      await latestApi!.ensureAssetUrlsBatch(['img_1']);
      await latestApi!.ensureAssetUrlsBatch(['img_2']);
      await latestApi!.ensureAssetUrlsBatch(['img_3']);
      await latestApi!.ensureAssetUrlsBatch(['img_4']);
    });

    const stats = latestApi!.getCacheStats();
    expect(stats.count).toBe(3);
    expect(stats.bytes).toBeLessThanOrEqual(stats.maxBytes);
    expect(revokedUrls).toContain('blob:mock/1');
    expect(latestApi!.assetUrls.img_1).toBeUndefined();
    expect(latestApi!.assetUrls.img_4).toBeDefined();
  });

  it('protects refcounted pinned URLs from LRU eviction until all pins are released', async () => {
    const sixtyMb = 60 * 1024 * 1024;
    getAssetMock.mockImplementation(async (id) => makeRecord(id, sixtyMb));

    const harness = mountWithProject(null);
    await harness.render(null);

    await act(async () => {
      await latestApi!.ensureAssetUrlsBatch(['pinned']);
      latestApi!.pinAssetUrls(['pinned']);
      latestApi!.pinAssetUrls(['pinned']);
      // Single batch exceeds 160 MB budget while protecting all three new items alongside pinned
      await latestApi!.ensureAssetUrlsBatch(['other_1', 'other_2', 'other_3']);
    });

    expect(latestApi!.assetUrls.pinned).toBeDefined();
    expect(latestApi!.getCacheStats().bytes).toBeGreaterThan(latestApi!.getCacheStats().maxBytes);

    await act(async () => {
      latestApi!.unpinAssetUrls(['pinned']);
    });
    // Still pinned once
    expect(latestApi!.assetUrls.pinned).toBeDefined();

    await act(async () => {
      latestApi!.unpinAssetUrls(['pinned']);
    });
    // Pin dropped to 0 -> evicted to honor 160 MB byte budget
    expect(latestApi!.assetUrls.pinned).toBeUndefined();
    expect(latestApi!.getCacheStats().bytes).toBeLessThanOrEqual(
      latestApi!.getCacheStats().maxBytes + 60 * 1024 * 1024,
    );
  });

  it('deduplicates inflight requests and prevents revoked inflight asset from re-inserting', async () => {
    let resolveDelayed!: (value: AssetRecord | null) => void;
    getAssetMock.mockImplementation(
      (id) =>
        new Promise((resolve) => {
          if (id === 'slow_asset') {
            resolveDelayed = resolve;
          } else {
            resolve(makeRecord(id, 1024));
          }
        }),
    );

    const harness = mountWithProject(null);
    await harness.render(null);

    await act(async () => {
      const p1 = latestApi!.ensureAssetUrl('slow_asset');
      const p2 = latestApi!.ensureAssetUrl('slow_asset');
      expect(getAssetMock).toHaveBeenCalledTimes(1);

      latestApi!.revokeAssetUrl('slow_asset');
      resolveDelayed(makeRecord('slow_asset', 1024));
      await Promise.all([p1, p2]);
    });

    expect(latestApi!.assetUrls.slow_asset).toBeUndefined();
    expect(latestApi!.getCacheStats().count).toBe(0);
  });

  it('does not re-fetch visible assets on dialogue text edits and revokes all URLs on unmount', async () => {
    getAssetMock.mockImplementation(async (id) => makeRecord(id, 2048));
    const project = createDefaultProject('tr');
    project.mainMenu.backgroundAssetId = 'bg_1';

    const harness = mountWithProject(project);
    await harness.render(project);
    expect(getAssetMock).toHaveBeenCalledTimes(1);

    const editedProject: TaleboundProject = {
      ...project,
      scenes: project.scenes.map((sc, i) =>
        i === 0 ? {...sc, dialogueText: 'Yeni diyalog metni...'} : sc,
      ),
    };
    await harness.render(editedProject);
    expect(getAssetMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      root.unmount();
    });
    expect(revokedUrls).toContain(createdUrls[0]);
  });
});

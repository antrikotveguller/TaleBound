// @vitest-environment jsdom
import {IDBFactory, IDBObjectStore as FakeIDBObjectStore} from 'fake-indexeddb';
import {act, useCallback, useRef, useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  closeDatabaseConnectionForTests,
  loadProject,
  saveProject,
} from '../../db/indexedDb';
import type {
  AssetMeta,
  SaveStatus,
  TaleboundProject,
  UiLanguageCode,
  UiThemeId,
} from '../../types/project';
import {TAB_SYNC_STORAGE_KEY} from '../../utils/tabSync';
import {useProjectPersistence} from './useProjectPersistence';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

type HookApi = ReturnType<typeof useProjectPersistence> & {
  project: TaleboundProject | null;
  saveStatus: SaveStatus;
  hydrationError: string | null;
  isHydrating: boolean;
  updateTitle: (title: string) => void;
};

async function waitForCondition(predicate: () => boolean, timeoutMs = 2000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
  }
  if (!predicate()) {
    throw new Error(`Condition not met within ${timeoutMs}ms`);
  }
}

describe('useProjectPersistence multi-tab conflict & revision protection', () => {
  let container: HTMLDivElement;
  let root: Root;
  let latestApi: HookApi | null = null;

  beforeEach(() => {
    closeDatabaseConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
    window.localStorage.clear();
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
    closeDatabaseConnectionForTests();
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  async function mountHarness() {
    function Harness() {
      const [project, setProject] = useState<TaleboundProject | null>(null);
      const [, setAssetMetas] = useState<AssetMeta[]>([]);
      const [isHydrating, setIsHydrating] = useState(true);
      const [hydrationError, setHydrationError] = useState<string | null>(null);
      const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
      const mountedRef = useRef(true);
      const langRef = useRef<UiLanguageCode>('tr');
      const uiThemeRef = useRef<UiThemeId>('dark');
      const showNotice = useCallback(() => {}, []);
      const ensureAssetUrlsBatch = useCallback(async () => {}, []);
      const revokeAllUrls = useCallback(() => {}, []);

      const persistence = useProjectPersistence({
        project,
        setProject,
        setAssetMetas,
        isHydrating,
        setIsHydrating,
        hydrationError,
        setHydrationError,
        setSaveStatus,
        showNotice,
        ensureAssetUrlsBatch,
        revokeAllUrls,
        mountedRef,
        langRef,
        uiThemeRef,
      });

      latestApi = {
        ...persistence,
        project,
        saveStatus,
        hydrationError,
        isHydrating,
        updateTitle: (title: string) => {
          setProject((prev) =>
            prev
              ? {
                  ...prev,
                  mainMenu: {...prev.mainMenu, gameTitle: title},
                  updatedAt: Date.now(),
                }
              : prev,
          );
        },
      };
      return null;
    }

    await act(async () => {
      root.render(<Harness />);
    });
    await waitForCondition(() => Boolean(latestApi && !latestApi.isHydrating && latestApi.project !== null));
  }

  it('locks autosave on RevisionConflictError and prevents silent overwrite until reloaded', async () => {
    await mountHarness();

    expect(latestApi?.hydrationError).toBeNull();
    expect(latestApi?.project).not.toBeNull();
    expect(latestApi?.project?.revision).toBe(1);

    // Another tab writes revision 2 directly to IndexedDB without notifying BroadcastChannel yet
    const stored = await loadProject();
    expect(stored).not.toBeNull();
    await saveProject(
      {
        ...stored!,
        mainMenu: {...stored!.mainMenu, gameTitle: 'Diğer Sekme Kazanan Veri'},
      },
      {expectedRevision: 1},
    );

    // Local stale tab edits title -> debounced autosave attempts write with expectedRevision 1 -> RevisionConflictError!
    await act(async () => {
      latestApi?.updateTitle('Eski Sekmeden Gelen Değişiklik');
    });
    await waitForCondition(() => latestApi?.multiTabConflict !== null);

    expect(latestApi?.saveStatus).toBe('error');

    // IndexedDB must still retain the other tab's data
    expect((await loadProject())?.mainMenu.gameTitle).toBe('Diğer Sekme Kazanan Veri');

    // Even if conflict banner is dismissed, autosave stays locked so further edits cannot overwrite silently
    await act(async () => {
      latestApi?.dismissMultiTabConflict();
      latestApi?.updateTitle('Sessiz Üzerine Yazma Denemesi');
      await new Promise((r) => setTimeout(r, 250));
    });
    expect((await loadProject())?.mainMenu.gameTitle).toBe('Diğer Sekme Kazanan Veri');

    // Reloading latest from IndexedDB restores revision 2 and unlocks autosave cleanly
    await act(async () => {
      await latestApi?.runHydration();
    });
    await waitForCondition(() => latestApi?.project?.revision === 2);

    expect(latestApi?.project?.mainMenu.gameTitle).toBe('Diğer Sekme Kazanan Veri');
    expect(latestApi?.saveStatus).toBe('saved');

    // After reload, subsequent edits save normally at revision 3
    await act(async () => {
      latestApi?.updateTitle('Yenileme Sonrası Güncelleme');
    });
    await waitForCondition(() => latestApi?.saveStatus === 'saved', 2000);
    // Also wait if saveStatus transitioned saving -> saved cleanly
    await new Promise((r) => setTimeout(r, 50));
    expect((await loadProject())?.mainMenu.gameTitle).toBe('Yenileme Sonrası Güncelleme');
    expect((await loadProject())?.revision).toBe(3);
  });

  it('pauses autosave on remote db-updated StorageEvent and supports explicit local overwrite resolution', async () => {
    await mountHarness();

    expect(latestApi?.project?.revision).toBe(1);

    const stored = await loadProject();
    await saveProject(
      {
        ...stored!,
        mainMenu: {...stored!.mainMenu, gameTitle: 'Uzak Sekme Revision 2'},
      },
      {expectedRevision: 1},
    );

    // Simulate StorageEvent fallback notification from remote tab reporting revision 2 BEFORE local edit
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: TAB_SYNC_STORAGE_KEY,
          newValue: JSON.stringify({
            type: 'db-updated',
            tabId: 'remote_tab_999',
            msgId: 'remote_tab_999:1:1700000000000',
            timestamp: Date.now(),
            reason: 'save',
            updatedAt: Date.now(),
            revision: 2,
          }),
        }),
      );
    });
    await waitForCondition(() => latestApi?.multiTabConflict !== null, 2000);

    expect(latestApi?.multiTabConflict?.remoteRevision).toBe(2);
    expect(latestApi?.saveStatus).toBe('error');

    // Editing while autosave is locked after remote db-updated must NOT write to IndexedDB
    await act(async () => {
      latestApi?.updateTitle('Yerel Kurtarılacak Taslak');
      await new Promise((r) => setTimeout(r, 250));
    });
    // Remote revision 2 remains untouched in IndexedDB
    expect((await loadProject())?.mainMenu.gameTitle).toBe('Uzak Sekme Revision 2');

    // User explicitly chooses to overwrite remote changes with local state
    let resolved = false;
    await act(async () => {
      resolved = Boolean(await latestApi?.resolveConflictOverwriteLocal());
    });
    expect(resolved).toBe(true);
    expect(latestApi?.multiTabConflict).toBeNull();
    expect(latestApi?.saveStatus).toBe('saved');

    const overwritten = await loadProject();
    expect(overwritten?.mainMenu.gameTitle).toBe('Yerel Kurtarılacak Taslak');
    expect(overwritten?.revision).toBe(3);

    // Autosave is unlocked again after explicit resolution
    await act(async () => {
      latestApi?.updateTitle('Çözüm Sonrası Devam');
    });
    await waitForCondition(() => latestApi?.saveStatus === 'saving', 1000);
    await waitForCondition(() => latestApi?.saveStatus === 'saved', 2000);
    expect((await loadProject())?.mainMenu.gameTitle).toBe('Çözüm Sonrası Devam');
    expect((await loadProject())?.revision).toBe(4);
  });

  it('does not revoke active object URLs or clear project state when startNewProject fails', async () => {
    const revokeSpy = vi.fn();
    let localApi: HookApi | null = null;

    function FailingResetHarness() {
      const [project, setProject] = useState<TaleboundProject | null>(null);
      const [, setAssetMetas] = useState<AssetMeta[]>([]);
      const [isHydrating, setIsHydrating] = useState(true);
      const [hydrationError, setHydrationError] = useState<string | null>(null);
      const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
      const mountedRef = useRef(true);
      const langRef = useRef<UiLanguageCode>('tr');
      const uiThemeRef = useRef<UiThemeId>('dark');
      const showNotice = useCallback(() => {}, []);
      const ensureAssetUrlsBatch = useCallback(async () => {}, []);

      const persistence = useProjectPersistence({
        project,
        setProject,
        setAssetMetas,
        isHydrating,
        setIsHydrating,
        hydrationError,
        setHydrationError,
        setSaveStatus,
        showNotice,
        ensureAssetUrlsBatch,
        revokeAllUrls: revokeSpy,
        mountedRef,
        langRef,
        uiThemeRef,
      });

      localApi = {
        ...persistence,
        project,
        saveStatus,
        hydrationError,
        isHydrating,
        updateTitle: () => {},
      };
      return null;
    }

    await act(async () => {
      root.render(<FailingResetHarness />);
    });
    await waitForCondition(() => Boolean(localApi && !localApi.isHydrating && localApi.project !== null));

    const originalTitle = localApi!.project!.mainMenu.gameTitle;
    const origPut = FakeIDBObjectStore.prototype.put;
    vi.spyOn(FakeIDBObjectStore.prototype, 'put').mockImplementation(function (
      this: InstanceType<typeof FakeIDBObjectStore>,
      ...args: [unknown, IDBValidKey?]
    ) {
      if (this.name === 'projects') {
        throw new DOMException('Quota exceeded during reset', 'QuotaExceededError');
      }
      return origPut.apply(this, args as [unknown, IDBValidKey]);
    });

    await act(async () => {
      await localApi!.startNewProject();
    });

    expect(revokeSpy).not.toHaveBeenCalled();
    expect(localApi!.project?.mainMenu.gameTitle).toBe(originalTitle);
    expect(localApi!.saveStatus).toBe('error');
  });

  it('locks stale autosave when another tab broadcasts a remote import', async () => {
    await mountHarness();
    expect(latestApi?.project?.revision).toBe(1);

    const stored = await loadProject();
    await saveProject(
      {
        ...stored!,
        mainMenu: {...stored!.mainMenu, gameTitle: 'Uzak İçe Aktarılan Oyun'},
      },
      {expectedRevision: 1},
    );

    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: TAB_SYNC_STORAGE_KEY,
          newValue: JSON.stringify({
            type: 'db-updated',
            tabId: 'importer_tab_42',
            msgId: 'importer_tab_42:1:1700000000000',
            timestamp: Date.now(),
            reason: 'import',
            updatedAt: Date.now(),
            revision: 2,
          }),
        }),
      );
    });
    await waitForCondition(() => latestApi?.multiTabConflict?.reason === 'import', 2000);

    await act(async () => {
      latestApi?.updateTitle('Eski Sekmenin Import Üzerine Yazma Denemesi');
      await new Promise((r) => setTimeout(r, 250));
    });

    expect((await loadProject())?.mainMenu.gameTitle).toBe('Uzak İçe Aktarılan Oyun');
    expect((await loadProject())?.revision).toBe(2);
  });
});

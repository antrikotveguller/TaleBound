// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../../data/genreTemplates';
import {I18nProvider} from '../../i18n/I18nContext';
import type {AppIdentityMetadata, AssetMeta} from '../../types/project';
import {createDefaultAppIdentity} from '../../utils/appIdentity';
import {AppIdentityEditorModal} from './AppIdentityEditorModal';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('AppIdentityEditorModal', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('switches across Identity, Icons, Previews, and Validation tabs and updates metadata', () => {
    const project = createDefaultProject('tr');
    project.appIdentity = {
      ...createDefaultAppIdentity(project),
      appName: 'Gece Vardiyası',
      shortName: 'Gece',
      originalSourceAssetId: 'img_master',
      icons: {
        ...createDefaultAppIdentity(project).icons,
        favicon: 'img_fav',
      },
    };
    const assetMetas: AssetMeta[] = [
      {
        assetId: 'img_master',
        contentHash: 'aaa',
        kind: 'image',
        fileName: 'master.png',
        mimeType: 'image/png',
        size: 1000,
        width: 1024,
        height: 1024,
        createdAt: 1,
      },
      {
        assetId: 'img_fav',
        contentHash: 'bbb',
        kind: 'image',
        fileName: 'fav.png',
        mimeType: 'image/png',
        size: 500,
        width: 64,
        height: 64,
        createdAt: 1,
      },
    ];
    const assetUrls = {
      img_master: 'blob:http://localhost/master',
      img_fav: 'blob:http://localhost/fav',
    };

    const onUpdate = vi.fn<(patch: Partial<AppIdentityMetadata>) => void>();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <AppIdentityEditorModal
            isOpen
            project={project}
            assetMetas={assetMetas}
            assetUrls={assetUrls}
            onEnsureAssetUrls={async () => {}}
            onUploadAssetToPool={async () => null}
            onUpdateAppIdentity={onUpdate}
            onResetAppIdentity={() => {}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });

    // Identity tab renders name & colors, and does NOT render App Category
    expect(container.textContent).toContain('Uygulama Kimliği & İkon Editörü');
    const nameInput = container.querySelector('#ai-app-name') as HTMLInputElement;
    expect(nameInput.value).toBe('Gece Vardiyası');
    expect(container.querySelector('#ai-category')).toBeNull();

    // Switch to Icons tab
    const tabs = Array.from(container.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    act(() => {
      tabs[1].click();
    });
    expect(container.textContent).toContain('Orijinal Kaynak Görsel');
    expect(container.textContent).toContain('Apple Touch Icon (180×180)');
    expect(container.textContent).toContain('Maskable İkon (512×512)');

    // Switch to Previews tab
    act(() => {
      tabs[2].click();
    });
    expect(container.textContent).toContain('Tarayıcı Sekmesi');
    expect(container.textContent).toContain('Mobil Ana Ekran');
    expect(container.textContent).toContain('Android Uygulama Simgesi');
    expect(container.textContent).toContain('PWA Açılış Ekranı');
    expect(container.textContent).toContain('Maskable İkon Görünümü');

    // Switch to Validation tab
    act(() => {
      tabs[3].click();
    });
    expect(container.textContent).toContain('Salt Okunur Web App Manifest Önizlemesi');
    expect(container.textContent).toContain('"schema_ready_for_pwa": true');
  });

  it('requires inline confirmation before overwriting an occupied icon slot', () => {
    const project = createDefaultProject('tr');
    project.appIdentity = {
      ...createDefaultAppIdentity(project),
      appName: 'Test',
      shortName: 'Test',
      originalSourceAssetId: 'img_new',
      icons: {
        ...createDefaultAppIdentity(project).icons,
        favicon: 'img_old',
      },
    };
    const assetMetas: AssetMeta[] = [
      {
        assetId: 'img_old',
        contentHash: '111',
        kind: 'image',
        fileName: 'old.png',
        mimeType: 'image/png',
        size: 100,
        width: 64,
        height: 64,
        createdAt: 1,
      },
      {
        assetId: 'img_new',
        contentHash: '222',
        kind: 'image',
        fileName: 'new.png',
        mimeType: 'image/png',
        size: 100,
        width: 64,
        height: 64,
        createdAt: 1,
      },
    ];
    const onUpdate = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <AppIdentityEditorModal
            isOpen
            project={project}
            assetMetas={assetMetas}
            assetUrls={{}}
            onEnsureAssetUrls={async () => {}}
            onUploadAssetToPool={async () => null}
            onUpdateAppIdentity={onUpdate}
            onResetAppIdentity={() => {}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });

    const tabs = Array.from(container.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    act(() => {
      tabs[1].click();
    });

    // Click pool picker button on first icon slot (favicon)
    const poolButtons = Array.from(
      container.querySelectorAll('button[title="Havuzdan Seç"]'),
    ) as HTMLButtonElement[];
    expect(poolButtons.length).toBeGreaterThan(0);
    act(() => {
      poolButtons[0].click();
    });

    // Choose img_new (new.png)
    const pickerOption = Array.from(container.querySelectorAll('[role="dialog"] button')).find(
      (btn) => btn.textContent?.includes('new.png'),
    ) as HTMLButtonElement;
    expect(pickerOption).toBeTruthy();
    act(() => {
      pickerOption.click();
    });

    // Inline alertdialog confirmation must appear and update must NOT happen yet
    expect(onUpdate).not.toHaveBeenCalled();
    const alertDialog = container.querySelector('[role="alertdialog"]');
    expect(alertDialog).toBeTruthy();

    // Confirm overwrite
    const confirmBtn = Array.from(alertDialog!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Değiştir'),
    ) as HTMLButtonElement;
    act(() => {
      confirmBtn.click();
    });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0][0].icons.favicon).toBe('img_new');
  });
});

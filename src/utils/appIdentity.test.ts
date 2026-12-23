import {describe, expect, it} from 'vitest';
import {createDefaultProject} from '../data/genreTemplates';
import {
  APP_IDENTITY_ICON_FOLDER,
  buildFutureWebAppManifestDraft,
  sanitizeAppIdentity,
  validateAppIdentity,
} from './appIdentity';
import {validateProject} from './projectValidation';
import {
  collectActiveProjectAssetIds,
  countAssetUsages,
  inferAssetFolder,
} from './virtualFs';

describe('appIdentity project persistence and backup integrity', () => {
  it('preserves appIdentity metadata and icon references through validateProject roundtrip', () => {
    const project = createDefaultProject('tr');
    project.appIdentity = sanitizeAppIdentity({
      appName: 'Son Mektup',
      shortName: 'SonMektup',
      description: 'Kayıp bir mektubun izinde.',
      author: 'TaleBound Yazar',
      // legacy category field in saved projects should be ignored without breaking load
      category: 'books',
      themeColor: '#D97706',
      backgroundColor: '#0F172A',
      displayMode: 'standalone',
      orientation: 'portrait',
      originalSourceAssetId: 'asset_master_1',
      icons: {
        favicon: 'asset_fav_1',
        favicon16: 'asset_16',
        favicon32: 'asset_32',
        favicon48: 'asset_48',
        appleTouchIcon: 'asset_180',
        icon192: 'asset_192',
        icon512: 'asset_512',
        maskableIcon: 'asset_mask_512',
        splashImage: 'asset_splash_1',
      },
      derivedFrom: {
        icon192: 'asset_master_1',
        maskableIcon: 'asset_master_1',
      },
    });

    const roundtripped = validateProject(JSON.parse(JSON.stringify(project)));
    expect(roundtripped.appIdentity).toEqual(project.appIdentity);

    const activeIds = collectActiveProjectAssetIds(roundtripped);
    expect(activeIds.has('asset_master_1')).toBe(true);
    expect(activeIds.has('asset_fav_1')).toBe(true);
    expect(activeIds.has('asset_192')).toBe(true);
    expect(activeIds.has('asset_512')).toBe(true);
    expect(activeIds.has('asset_mask_512')).toBe(true);
    expect(activeIds.has('asset_splash_1')).toBe(true);

    expect(countAssetUsages(roundtripped, 'asset_master_1')).toBe(1);
    expect(inferAssetFolder({assetId: 'asset_192', kind: 'image'}, roundtripped)).toBe(
      APP_IDENTITY_ICON_FOLDER,
    );
  });

  it('flags broken asset refs and builds read-only manifest draft cleanly', () => {
    const project = createDefaultProject('tr');
    project.appIdentity = sanitizeAppIdentity({
      appName: 'Gece Treni',
      shortName: 'GeceTreni',
      icons: {
        favicon: 'asset_deleted',
        icon192: 'asset_192',
        icon512: 'asset_512',
      },
    });

    const metas = [
      {assetId: 'asset_192', kind: 'image' as const, mimeType: 'image/png', width: 192, height: 192},
      {assetId: 'asset_512', kind: 'image' as const, mimeType: 'image/png', width: 512, height: 512},
    ];

    const report = validateAppIdentity(project.appIdentity, metas);
    expect(report.isManifestReady).toBe(false);
    expect(report.errors.some((e) => e.code === 'broken-asset-ref' && e.slotId === 'favicon')).toBe(
      true,
    );

    const draft = buildFutureWebAppManifestDraft(project.appIdentity, project, metas);
    expect(draft.name).toBe('Gece Treni');
    expect(draft.categories).toEqual(['games']);
    expect(draft.icons).toHaveLength(2);
    expect(draft.talebound_meta.schema_ready_for_pwa).toBe(true);
  });
});

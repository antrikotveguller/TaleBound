import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_ICON_SLOT_IDS,
  buildFutureWebAppManifestDraft,
  collectAppIdentityAssetIds,
  computeHexContrastRatio,
  countAppIdentityAssetUsages,
  createDefaultAppIdentity,
  normalizeAppHexColor,
  pickReadableForeground,
  sanitizeAppIdentity,
  validateAppIdentity,
} from './appIdentity';

test('createDefaultAppIdentity derives defaults from project title, author, and theme', () => {
  const def = createDefaultAppIdentity({
    mainMenu: {
      gameTitle: 'Gece Vardiyası: Son İstasyon',
      creditsAuthorText: 'Stüdyo Tale',
    } as never,
    theme: {
      accentColor: '#f5b041',
      dialogueBgColor: '#121622',
    } as never,
  });

  assert.equal(def.appName, 'Gece Vardiyası: Son İstasyon');
  assert.equal(def.shortName, 'Gece Vardiya');
  assert.equal(def.author, 'Stüdyo Tale');
  assert.equal(def.themeColor, '#F5B041');
  assert.equal(def.backgroundColor, '#121622');
  assert.equal(def.displayMode, 'standalone');
  assert.equal(def.orientation, 'any');
  assert.equal(def.originalSourceAssetId, null);
  for (const slotId of APP_ICON_SLOT_IDS) {
    assert.equal(def.icons[slotId], null);
  }
});

test('sanitizeAppIdentity blocks unsafe paths, invalid colors, invalid enums, and forbidden keys', () => {
  const clean = sanitizeAppIdentity({
    appName: 'A'.repeat(200),
    shortName: 'B'.repeat(80),
    description: 'C'.repeat(800),
    author: 'D'.repeat(200),
    category: 'invalid-cat', // legacy field safely ignored
    themeColor: 'javascript:alert(1)',
    backgroundColor: '#abc',
    displayMode: 'popup',
    orientation: 'upside-down',
    startUrlHint: 'javascript:alert(1)',
    scopeHint: '../../etc/',
    originalSourceAssetId: '__proto__',
    icons: {
      favicon: 'constructor',
      icon192: '  asset_192  ',
      icon512: 'asset_512',
    },
    derivedFrom: {
      icon192: 'asset_master',
      maskableIcon: 'asset_master', // maskableIcon is null so should be stripped
    },
  });

  assert.equal(clean.appName.length, 80);
  assert.equal(clean.shortName.length, 30);
  assert.equal(clean.description.length, 500);
  assert.equal(clean.author.length, 120);
  assert.equal('category' in clean, false);
  assert.equal(clean.themeColor, '#0F172A');
  assert.equal(clean.backgroundColor, '#AABBCC');
  assert.equal(clean.displayMode, 'standalone');
  assert.equal(clean.orientation, 'any');
  assert.equal(clean.startUrlHint, './');
  assert.equal(clean.scopeHint, './');
  assert.equal(clean.originalSourceAssetId, null);
  assert.equal(clean.icons.favicon, null);
  assert.equal(clean.icons.icon192, 'asset_192');
  assert.equal(clean.icons.icon512, 'asset_512');
  assert.deepEqual(clean.derivedFrom, {icon192: 'asset_master'});
});

test('collectAppIdentityAssetIds and countAppIdentityAssetUsages deduplicate shared icons and preserve source', () => {
  const id = sanitizeAppIdentity({
    originalSourceAssetId: 'asset_master',
    icons: {
      favicon: 'asset_master',
      icon192: 'asset_192',
      icon512: 'asset_512',
      maskableIcon: 'asset_512',
    },
  });

  assert.deepEqual(collectAppIdentityAssetIds(id).sort(), ['asset_192', 'asset_512', 'asset_master']);
  assert.equal(countAppIdentityAssetUsages(id, 'asset_master'), 2);
  assert.equal(countAppIdentityAssetUsages(id, 'asset_512'), 2);
  assert.equal(countAppIdentityAssetUsages(id, 'asset_missing'), 0);
});

test('validateAppIdentity detects missing fields, unsafe mime, non-square, low-res, and broken refs', () => {
  const id = sanitizeAppIdentity({
    appName: 'Demo',
    shortName: 'VeryLongAppTitleForMobile',
    themeColor: '#1E293B',
    backgroundColor: '#0F172A',
    icons: {
      favicon: 'missing_asset',
      icon192: 'asset_small',
      icon512: 'asset_svg',
      appleTouchIcon: 'asset_nonsq',
    },
  });

  const report = validateAppIdentity(id, [
    {assetId: 'asset_small', kind: 'image', mimeType: 'image/png', width: 100, height: 100},
    {assetId: 'asset_svg', kind: 'image', mimeType: 'image/svg+xml', width: 512, height: 512},
    {assetId: 'asset_nonsq', kind: 'image', mimeType: 'image/png', width: 200, height: 180},
  ]);

  assert.equal(report.isManifestReady, false);
  const errorCodes = new Set(report.errors.map((e) => e.code));
  const warnCodes = new Set(report.warnings.map((w) => w.code));

  assert.ok(errorCodes.has('broken-asset-ref'));
  assert.ok(errorCodes.has('icon-too-small'));
  assert.ok(errorCodes.has('invalid-asset-mime'));
  assert.ok(warnCodes.has('short-name-too-long'));
  assert.ok(warnCodes.has('missing-description'));
  assert.ok(warnCodes.has('missing-author'));
  assert.ok(warnCodes.has('icon-not-square'));
});

test('buildFutureWebAppManifestDraft produces valid W3C structure and high readiness score when complete', () => {
  const id = sanitizeAppIdentity({
    appName: 'Kızıl Liman',
    shortName: 'KızılLiman',
    description: 'Bir gizem görsel romanı.',
    author: 'TaleBound Studio',
    themeColor: '#D97706',
    backgroundColor: '#0F172A',
    displayMode: 'fullscreen',
    orientation: 'landscape',
    originalSourceAssetId: 'src_1',
    icons: {
      favicon: 'fav',
      favicon16: 'f16',
      favicon32: 'f32',
      favicon48: 'f48',
      appleTouchIcon: 'app180',
      icon192: 'i192',
      icon512: 'i512',
      maskableIcon: 'm512',
      splashImage: 'sp1',
    },
  });

  const metas = [
    {assetId: 'src_1', kind: 'image' as const, mimeType: 'image/png', width: 1024, height: 1024},
    {assetId: 'fav', kind: 'image' as const, mimeType: 'image/png', width: 64, height: 64},
    {assetId: 'f16', kind: 'image' as const, mimeType: 'image/png', width: 16, height: 16},
    {assetId: 'f32', kind: 'image' as const, mimeType: 'image/png', width: 32, height: 32},
    {assetId: 'f48', kind: 'image' as const, mimeType: 'image/png', width: 48, height: 48},
    {assetId: 'app180', kind: 'image' as const, mimeType: 'image/png', width: 180, height: 180},
    {assetId: 'i192', kind: 'image' as const, mimeType: 'image/png', width: 192, height: 192},
    {assetId: 'i512', kind: 'image' as const, mimeType: 'image/png', width: 512, height: 512},
    {assetId: 'm512', kind: 'image' as const, mimeType: 'image/png', width: 512, height: 512},
    {assetId: 'sp1', kind: 'image' as const, mimeType: 'image/png', width: 1080, height: 1920},
  ];

  const report = validateAppIdentity(id, metas);
  assert.equal(report.isManifestReady, true);
  assert.equal(report.errors.length, 0);
  assert.equal(report.warnings.length, 0);
  assert.equal(report.readinessScore, 100);

  const draft = buildFutureWebAppManifestDraft(
    id,
    {
      gameLanguage: 'tr',
      mainMenu: {gameTitle: 'Fallback'} as never,
      theme: {accentColor: '#000000', dialogueBgColor: '#000000'} as never,
    },
    metas,
  );

  assert.equal(draft.name, 'Kızıl Liman');
  assert.equal(draft.short_name, 'KızılLiman');
  assert.equal(draft.display, 'fullscreen');
  assert.equal(draft.orientation, 'landscape');
  assert.deepEqual(draft.categories, ['games']);
  assert.equal(draft.icons.filter((i) => i.purpose === 'maskable').length, 1);
  assert.equal(draft.talebound_meta.schema_ready_for_pwa, true);
  assert.equal(draft.talebound_meta.has_splash_image, true);
});

test('color helpers compute contrast and pick readable foreground accurately', () => {
  assert.equal(normalizeAppHexColor('#abc', '#000000'), '#AABBCC');
  assert.ok(computeHexContrastRatio('#000000', '#FFFFFF') > 20);
  assert.equal(pickReadableForeground('#0F172A'), '#FFFFFF');
  assert.equal(pickReadableForeground('#FFFFFF'), '#0F172A');
});

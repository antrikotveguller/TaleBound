import {describe, expect, it} from 'vitest';
import {createDefaultCharacter, createDefaultProject, GENRE_TEMPLATES} from '../data/genreTemplates';
import {DEFAULT_RESOLUTION_ID} from './resolution';
import {
  SUPPORTED_PROJECT_SCHEMA_MAX,
  SUPPORTED_PROJECT_SCHEMA_MIN,
  validateProject,
  validateProjectSchemaVersion,
} from './projectValidation';

describe('projectValidation', () => {
  it('validates createDefaultProject cleanly', () => {
    const project = createDefaultProject('tr');
    const validated = validateProject(project);

    expect(validated.schemaVersion).toBe(2);
    expect(validated.scenes.length).toBeGreaterThanOrEqual(1);
    expect(validated.resolution).toBe(DEFAULT_RESOLUTION_ID);
    expect(validated.mainMenu.gameTitle).toBe(project.mainMenu.gameTitle);
  });

  it('normalizes empty scenes, missing mainMenu, invalid resolution, and negative/NaN numeric values', () => {
    const base = createDefaultProject('en');
    const malformed = {
      ...base,
      resolution: '9999x9999',
      mainMenu: undefined,
      theme: {
        ...base.theme,
        dialogueOpacity: Number.NaN,
        typewriterSpeedMs: -250,
      },
      audioSettings: {
        muted: false,
        volume: -50,
      },
      scenes: [],
    };

    const normalizedEmptyScenes = validateProject(malformed);
    expect(normalizedEmptyScenes.scenes.length).toBeGreaterThanOrEqual(1);
    expect(normalizedEmptyScenes.resolution).toBe(DEFAULT_RESOLUTION_ID);
    expect(normalizedEmptyScenes.mainMenu.gameTitle).toBe('');
    expect(normalizedEmptyScenes.mainMenu.gameSubtitle).toBe('');
    expect(normalizedEmptyScenes.mainMenu.startButtonText).toBe('');
    expect(normalizedEmptyScenes.theme.dialogueOpacity).toBe(base.theme.dialogueOpacity);
    expect(normalizedEmptyScenes.theme.typewriterSpeedMs).toBeGreaterThanOrEqual(10);
    expect(normalizedEmptyScenes.audioSettings.volume).toBe(0);

    // Also test character bounds clamping with negative / NaN values
    const withBrokenCharacter = {
      ...base,
      scenes: [
        {
          ...base.scenes[0],
          characters: [
            {
              ...createDefaultCharacter(1, 'en'),
              scale: -10,
              startX: -40,
              startY: Number.NaN,
              endX: 999,
              endY: Number.POSITIVE_INFINITY,
              durationMs: -100,
            },
          ],
        },
      ],
    };

    const normalizedCharScene = validateProject(withBrokenCharacter);
    const ch = normalizedCharScene.scenes[0].characters[0];
    expect(ch.scale).toBe(25);
    expect(ch.startX).toBe(0);
    expect(ch.startY).toBe(56);
    expect(ch.endX).toBe(100);
    expect(ch.endY).toBe(56);
    expect(ch.durationMs).toBe(100);
  });

  it('enforces schemaVersion range checks in strict mode and validateProjectSchemaVersion', () => {
    expect(SUPPORTED_PROJECT_SCHEMA_MIN).toBe(1);
    expect(SUPPORTED_PROJECT_SCHEMA_MAX).toBe(2);

    // Valid versions (v1, v2, and undefined for legacy)
    expect(() => validateProjectSchemaVersion(1)).not.toThrow();
    expect(() => validateProjectSchemaVersion(2)).not.toThrow();
    expect(() => validateProjectSchemaVersion(undefined)).not.toThrow();

    // Unsupported versions
    for (const invalid of [0, 3, -1, 1.5, '2', null]) {
      expect(() => validateProjectSchemaVersion(invalid)).toThrow();
    }

    const v1Project = {...createDefaultProject('tr'), schemaVersion: 1};
    const migratedV1 = validateProject(v1Project, {strictSchemaVersion: true});
    expect(migratedV1.schemaVersion).toBe(2);

    const v3Project = {...createDefaultProject('tr'), schemaVersion: 3};
    expect(() => validateProject(v3Project, {strictSchemaVersion: true})).toThrow();

    const v0Project = {...createDefaultProject('tr'), schemaVersion: 0};
    expect(() => validateProject(v0Project, {strictSchemaVersion: true})).toThrow();
  });

  it('normalizes monotonic revision safely and rejects invalid references or oversized imports in strict mode', () => {
    const base = createDefaultProject('tr');
    const withoutRev = {...base};
    delete withoutRev.revision;
    expect(validateProject(withoutRev).revision).toBe(1);

    expect(validateProject({...base, revision: 9}).revision).toBe(9);
    expect(validateProject({...base, revision: -4}).revision).toBe(1);

    // Dead nextSceneId rejected in strictReferences mode
    const deadNextProject = {
      ...base,
      scenes: [
        {
          ...base.scenes[0],
          nextSceneId: 'scene_does_not_exist',
        },
      ],
    };
    expect(() => validateProject(deadNextProject, {strictReferences: true})).toThrow();

    // Circular parentId rejected in strictReferences mode
    const cyclicProject = {
      ...base,
      scenes: [
        {...base.scenes[0], id: 's1', parentId: 's2'},
        {...base.scenes[0], id: 's2', parentId: 's1'},
      ],
    };
    expect(() => validateProject(cyclicProject, {strictReferences: true})).toThrow();

    // Dead choice targetSceneId rejected in strictReferences mode
    const deadChoiceProject = {
      ...base,
      scenes: [
        {
          ...base.scenes[0],
          choices: [{id: 'c1', label: 'Go', targetSceneId: 'missing_target'}],
        },
      ],
    };
    expect(() => validateProject(deadChoiceProject, {strictReferences: true})).toThrow();

    // Oversized dialogue text rejected in strictImportLimits mode
    const hugeDialogueProject = {
      ...base,
      scenes: [
        {
          ...base.scenes[0],
          dialogueText: 'A'.repeat(25000),
        },
      ],
    };
    expect(() => validateProject(hugeDialogueProject, {strictImportLimits: true})).toThrow();
  });

  it('bounds credits fields in strict import mode and drops prototype-pollution keys', () => {
    const base = createDefaultProject('tr');

    const hugeCredits = {
      ...base,
      mainMenu: {
        ...base.mainMenu,
        creditsAuthorLabel: 'L'.repeat(500),
      },
    };
    expect(() => validateProject(hugeCredits, {strictImportLimits: true})).toThrow();

    const hugeCreditsText = {
      ...base,
      mainMenu: {
        ...base.mainMenu,
        creditsAuthorText: 'T'.repeat(25000),
      },
    };
    expect(() => validateProject(hugeCreditsText, {strictImportLimits: true})).toThrow();

    const rawWithProto = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    const rawScenes = rawWithProto.scenes as Array<Record<string, unknown>>;
    rawScenes[0].translations = JSON.parse(
      '{"__proto__":{"speakerName":"evil","dialogueText":"evil"},"constructor":{"speakerName":"evil","dialogueText":"evil"},"en":{"speakerName":"Hero","dialogueText":"Hi"}}',
    );
    rawWithProto.assetFolders = JSON.parse(
      '{"__proto__":"/evil","prototype":"/evil","valid_asset":"/images"}',
    );

    const sanitized = validateProject(rawWithProto);
    expect(Object.keys(sanitized.scenes[0].translations ?? {})).toEqual(['en']);
    expect(Object.keys(sanitized.assetFolders ?? {})).toEqual(['valid_asset']);
    expect(({} as Record<string, unknown>).speakerName).toBeUndefined();
  });

  it('safely normalizes malformed and non-finite visual effect payloads without unsafe casts', () => {
    const base = createDefaultProject('tr');
    const raw = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    const rawScenes = raw.scenes as Array<Record<string, unknown>>;
    rawScenes[0].backgroundEffect = {
      algorithm: 'bayer4x4',
      pixelSize: Number.POSITIVE_INFINITY,
      ditherStrength: Number.NEGATIVE_INFINITY,
      gamma: Number.NaN,
      customPalette: ['not-a-color', '#1122aa'],
    };
    rawScenes[0].characters = [
      {
        ...base.scenes[0].characters[0],
        effect: 'invalid-effect-string',
      },
    ];

    const validated = validateProject(raw);
    const bgFx = validated.scenes[0].backgroundEffect;
    expect(bgFx?.algorithm).toBe('bayer4x4');
    expect(Number.isFinite(bgFx?.pixelSize)).toBe(true);
    expect(Number.isFinite(bgFx?.ditherStrength)).toBe(true);
    expect(Number.isFinite(bgFx?.gamma)).toBe(true);
    expect(bgFx?.customPalette).toEqual(['#1122AA']);
    expect(validated.scenes[0].characters[0].effect?.algorithm).toBe('none');
  });

  it('creates completely empty story fields by default with no sample content', () => {
    for (const lang of ['tr', 'en', 'es', 'fr', 'ja'] as const) {
      const project = createDefaultProject(lang);
      expect(project.mainMenu.gameTitle).toBe('');
      expect(project.mainMenu.gameSubtitle).toBe('');
      expect(project.mainMenu.startButtonText).toBe('');
      expect(project.scenes).toHaveLength(1);
      expect(project.scenes[0].title).toBe('');
      expect(project.scenes[0].speakerName).toBe('');
      expect(project.scenes[0].dialogueText).toBe('');
      expect(project.scenes[0].characters).toEqual([]);
      expect(createDefaultCharacter(1, lang).name).toBe('');
    }

    for (const tpl of GENRE_TEMPLATES) {
      expect('sampleDialogue' in tpl).toBe(false);
      expect('defaultTitle' in tpl).toBe(false);
      expect('defaultSubtitle' in tpl).toBe(false);
    }
  });

  it('preserves existing user projects verbatim and never backfills sample text into empty fields', () => {
    const emptyRaw = createDefaultProject('tr');
    const validatedEmpty = validateProject({
      ...emptyRaw,
      scenes: [
        {
          ...emptyRaw.scenes[0],
          title: '',
          speakerName: '',
          dialogueText: '',
          characters: [{...createDefaultCharacter(1, 'tr'), name: ''}],
        },
      ],
    });
    expect(validatedEmpty.mainMenu.gameTitle).toBe('');
    expect(validatedEmpty.mainMenu.gameSubtitle).toBe('');
    expect(validatedEmpty.mainMenu.startButtonText).toBe('');
    expect(validatedEmpty.scenes[0].title).toBe('');
    expect(validatedEmpty.scenes[0].speakerName).toBe('');
    expect(validatedEmpty.scenes[0].dialogueText).toBe('');
    expect(validatedEmpty.scenes[0].characters[0].name).toBe('');

    const existingUserProject = {
      ...createDefaultProject('tr'),
      mainMenu: {
        ...createDefaultProject('tr').mainMenu,
        gameTitle: 'Benim Hikayem',
        gameSubtitle: 'Özel Alt Başlık',
        startButtonText: 'Hikayeyi Başlat',
      },
      scenes: [
        {
          id: 'scene_user_1',
          title: 'Açılış Bölümü',
          speakerName: 'Deniz',
          dialogueText: 'Kendi yazdığım ilk cümle.',
          backgroundAssetId: null,
          musicMode: 'continue' as const,
          musicAssetId: null,
          typewriterMode: 'default' as const,
          choices: [{id: 'c1', label: 'İlerle', targetSceneId: '__end__'}],
          characters: [{...createDefaultCharacter(1, 'tr'), id: 'ch_1', name: 'Deniz'}],
        },
      ],
      selectedSceneId: 'scene_user_1',
    };
    const preserved = validateProject(existingUserProject);
    expect(preserved.mainMenu.gameTitle).toBe('Benim Hikayem');
    expect(preserved.mainMenu.gameSubtitle).toBe('Özel Alt Başlık');
    expect(preserved.mainMenu.startButtonText).toBe('Hikayeyi Başlat');
    expect(preserved.scenes[0].title).toBe('Açılış Bölümü');
    expect(preserved.scenes[0].speakerName).toBe('Deniz');
    expect(preserved.scenes[0].dialogueText).toBe('Kendi yazdığım ilk cümle.');
    expect(preserved.scenes[0].characters[0].name).toBe('Deniz');
    expect(preserved.scenes[0].choices?.[0].label).toBe('İlerle');
  });

  it('generates/preserves unique non-generic storyUid and sanitizes pwaConfig persistence', () => {
    const legacyRaw = {
      ...createDefaultProject('tr'),
      projectId: 'active-project',
      storyUid: 'active-project',
      pwaConfig: {
        profile: 'offline-ready',
        displayMode: 'fullscreen',
        orientation: 'landscape',
        cacheVersion: 'My App v2!',
        includeOfflinePage: true,
        enableInstallPrompt: true,
        maxCacheMb: 999,
        offlineStrictFonts: true,
      },
    };
    const validated = validateProject(legacyRaw);
    expect(validated.storyUid).toBeTruthy();
    expect(validated.storyUid).not.toBe('active-project');
    expect(validated.pwaConfig?.profile).toBe('offline-ready');
    expect(validated.pwaConfig?.displayMode).toBe('fullscreen');
    expect(validated.pwaConfig?.maxCacheMb).toBe(250);
    expect(validated.pwaConfig?.cacheVersion).toBe('my-app-v2');

    const revalidated = validateProject(validated);
    expect(revalidated.storyUid).toBe(validated.storyUid);
    expect(revalidated.pwaConfig).toEqual(validated.pwaConfig);
  });
});

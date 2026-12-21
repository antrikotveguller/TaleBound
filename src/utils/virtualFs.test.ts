import {describe, expect, it} from 'vitest';
import {createDefaultCharacter, createDefaultProject} from '../data/genreTemplates';
import {
  buildAssetUsageCountMap,
  collectActiveProjectAssetIds,
  collectReferencedAssetIds,
  countAssetUsages,
} from './virtualFs';

describe('virtualFs asset ID collection', () => {
  it('collects main menu and scene/character/custom-music asset IDs without duplicates', () => {
    const project = createDefaultProject('tr');
    project.mainMenu.backgroundAssetId = 'asset_menu_bg';
    project.mainMenu.introAssetId = 'asset_intro';
    project.mainMenu.musicAssetId = 'asset_menu_bgm';

    const hero = {...createDefaultCharacter(1, 'tr'), assetId: 'asset_hero'};
    const npc = {...createDefaultCharacter(2, 'tr'), assetId: 'asset_npc'};

    const baseScene = project.scenes[0];
    baseScene.backgroundAssetId = 'asset_scene_1_bg';
    baseScene.musicMode = 'custom';
    baseScene.musicAssetId = 'asset_scene_1_bgm';
    baseScene.characters = [hero];

    project.scenes.push({
      ...baseScene,
      id: 'scene_2',
      title: 'İkinci Sahne',
      backgroundAssetId: 'asset_menu_bg', // duplicate with menu background
      musicMode: 'continue',
      musicAssetId: 'asset_ignored_when_continue',
      characters: [
        {...hero, id: 'c2_1', assetId: 'asset_hero'}, // duplicate
        {...npc, id: 'c2_2', assetId: 'asset_npc'},
      ],
    });

    project.scenes.push({
      ...baseScene,
      id: 'scene_3',
      title: 'Sessiz Sahne',
      backgroundAssetId: null,
      musicMode: 'mute',
      musicAssetId: 'asset_ignored_when_mute',
      characters: [{...hero, id: 'c3_1', assetId: null}],
    });

    // Orphan folder mapping must not appear in collected referenced IDs
    project.assetFolders = {
      asset_menu_bg: 'backgrounds',
      asset_orphan_unused: 'misc',
    };

    const activeSet = collectActiveProjectAssetIds(project);
    const referencedList = collectReferencedAssetIds(project);

    const expected = [
      'asset_menu_bg',
      'asset_intro',
      'asset_menu_bgm',
      'asset_scene_1_bg',
      'asset_scene_1_bgm',
      'asset_hero',
      'asset_npc',
    ];

    expect(Array.from(activeSet).sort()).toEqual([...expected].sort());
    expect(new Set(referencedList).size).toBe(referencedList.length);
    expect(referencedList.sort()).toEqual([...expected].sort());

    expect(activeSet.has('asset_ignored_when_continue')).toBe(false);
    expect(activeSet.has('asset_ignored_when_mute')).toBe(false);
    expect(activeSet.has('asset_orphan_unused')).toBe(false);
  });

  it('safely ignores null, undefined, and empty string asset IDs', () => {
    const project = createDefaultProject('en');
    project.mainMenu.backgroundAssetId = '';
    project.mainMenu.introAssetId = null;
    project.mainMenu.musicAssetId = undefined as unknown as null;

    project.scenes[0].backgroundAssetId = '';
    project.scenes[0].musicMode = 'custom';
    project.scenes[0].musicAssetId = '';
    project.scenes[0].characters = [
      {...project.scenes[0].characters[0], assetId: ''},
      {...project.scenes[0].characters[0], id: 'c2', assetId: null},
      {...project.scenes[0].characters[0], id: 'c3', assetId: undefined as unknown as null},
    ];

    expect(collectActiveProjectAssetIds(project).size).toBe(0);
    expect(collectReferencedAssetIds(project)).toEqual([]);
    expect(collectReferencedAssetIds(null)).toEqual([]);
    expect(collectReferencedAssetIds(undefined)).toEqual([]);
  });

  it('matches countAssetUsages exactly in a single pass on large projects (100 scenes x 10 chars)', () => {
    const project = createDefaultProject('tr');
    const baseScene = project.scenes[0];
    const baseChar = createDefaultCharacter(1, 'tr');
    project.mainMenu.backgroundAssetId = 'asset_0';
    project.mainMenu.musicAssetId = 'asset_1';
    project.scenes = Array.from({length: 100}, (_, sIdx) => ({
      ...baseScene,
      id: `scene_${sIdx}`,
      backgroundAssetId: `asset_${sIdx % 25}`,
      musicMode: sIdx % 3 === 0 ? 'custom' : 'continue',
      musicAssetId: `asset_${(sIdx + 5) % 40}`,
      characters: Array.from({length: 10}, (_, cIdx) => ({
        ...baseChar,
        id: `char_${sIdx}_${cIdx}`,
        assetId: `asset_${(sIdx * 7 + cIdx) % 50}`,
      })),
    }));

    const usageMap = buildAssetUsageCountMap(project);
    for (let i = 0; i < 60; i += 1) {
      const id = `asset_${i}`;
      expect(usageMap.get(id) ?? 0).toBe(countAssetUsages(project, id));
    }
    expect(buildAssetUsageCountMap(null).size).toBe(0);
  });
});

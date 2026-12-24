import {describe, expect, it} from 'vitest';
import {
  appendDialogueLog,
  applyVariableEffects,
  buildVnGameKey,
  buildVnReadStorageKey,
  buildVnSaveStorageKey,
  buildSaveFileEnvelope,
  buildSaveFileName,
  evaluateAdvanceInput,
  evaluateVariableCondition,
  filterPlayableChoices,
  findAvailableImportSlot,
  getLatestSaveSlot,
  parseVnSaveSlots,
  resolveFallbackOverwriteSlot,
  resolveTextSpeedMs,
  rewindDialogueLog,
  resolveVnGameId,
  validateAndParseSaveFile,
  VN_AUTO_SAVE_SLOT,
  VN_MAX_SAVE_FILE_BYTES,
  VN_POST_COMPLETE_GUARD_MS,
} from './vnPlayerEngine';

describe('vnPlayerEngine', () => {
  it('filterPlayableChoices rejects blank labels even when targetSceneId is set (Bug B root prevention)', () => {
    const choices = [
      {id: 'c_empty_linked', label: '   ', targetSceneId: 'scene_2'},
      {id: 'c_valid', label: 'Kapıyı aç', targetSceneId: 'scene_3'},
      {
        id: 'c_cond_fail',
        label: 'Gizli geçit',
        targetSceneId: 'scene_4',
        condition: {variable: 'hasKey', operator: 'truthy' as const},
      },
    ];

    const first = filterPlayableChoices(choices, 'tr', 'tr', {});
    expect(first.map((c) => c.id)).toEqual(['c_valid']);

    const unlocked = filterPlayableChoices(choices, 'tr', 'tr', {hasKey: true});
    expect(unlocked.map((c) => c.id)).toEqual(['c_valid', 'c_cond_fail']);
  });

  it('variable conditions and effects evaluate set, add, toggle, clear and numeric comparisons safely', () => {
    let vars = applyVariableEffects({}, [
      {variable: 'trust', op: 'set', value: 2},
      {variable: 'metGuide', op: 'toggle'},
    ]);
    expect(vars.trust).toBe(2);
    expect(vars.metGuide).toBe(true);

    vars = applyVariableEffects(vars, [{variable: 'trust', op: 'add', value: 3}]);
    expect(vars.trust).toBe(5);
    expect(evaluateVariableCondition(vars, {variable: 'trust', operator: 'gte', value: 5})).toBe(true);
    expect(evaluateVariableCondition(vars, {variable: 'trust', operator: 'lt', value: 5})).toBe(false);
    expect(evaluateVariableCondition(vars, {variable: 'metGuide', operator: 'eq', value: true})).toBe(true);

    vars = applyVariableEffects(vars, [
      {variable: 'metGuide', op: 'clear'},
      {variable: '__proto__', op: 'set', value: 'hacked'},
    ]);
    expect(evaluateVariableCondition(vars, {variable: 'metGuide', operator: 'truthy'})).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('evaluateAdvanceInput separates typing completion from advancement and blocks rapid double-click skips', () => {
    expect(
      evaluateAdvanceInput({
        isDialogueVisible: true,
        isTyping: true,
        hasChoices: false,
        nowMs: 1000,
        lastCompletedAtMs: 0,
        eventDetail: 1,
      }),
    ).toBe('complete');

    expect(
      evaluateAdvanceInput({
        isDialogueVisible: true,
        isTyping: false,
        hasChoices: false,
        nowMs: 1200,
        lastCompletedAtMs: 1000,
        eventDetail: 2,
      }),
    ).toBe('ignore');

    expect(
      evaluateAdvanceInput({
        isDialogueVisible: true,
        isTyping: false,
        hasChoices: false,
        nowMs: 1000 + VN_POST_COMPLETE_GUARD_MS - 30,
        lastCompletedAtMs: 1000,
        eventDetail: 1,
      }),
    ).toBe('ignore');

    expect(
      evaluateAdvanceInput({
        isDialogueVisible: true,
        isTyping: false,
        hasChoices: true,
        nowMs: 1500,
        lastCompletedAtMs: 1000,
        eventDetail: 1,
      }),
    ).toBe('ignore');

    expect(
      evaluateAdvanceInput({
        isDialogueVisible: true,
        isTyping: false,
        hasChoices: false,
        nowMs: 1000 + VN_POST_COMPLETE_GUARD_MS + 10,
        lastCompletedAtMs: 1000,
        eventDetail: 1,
      }),
    ).toBe('advance');
  });

  it('text speed presets, dialogue log deduplication, and origin-isolated save slots serialize cleanly', () => {
    expect(resolveTextSpeedMs('instant', 34)).toBe(0);
    expect(resolveTextSpeedMs('scene', 45)).toBe(45);
    expect(resolveTextSpeedMs('slow', 34)).toBe(52);

    let log = appendDialogueLog([], {
      id: '1',
      sceneId: 's1',
      speaker: 'Ela',
      text: 'Merhaba dünya',
    });
    log = appendDialogueLog(log, {
      id: '2',
      sceneId: 's1',
      speaker: 'Ela',
      text: 'Merhaba dünya',
    });
    expect(log).toHaveLength(1);

    const branched = appendDialogueLog(
      [{id: '1', sceneId: 's1', speaker: 'Ela', text: 'Merhaba dünya', choiceTaken: 'Kapıyı Aç'}],
      {id: '2', sceneId: 's2', speaker: 'Rehber', text: 'İçeri hoş geldin.'},
    );
    const rewoundExplicit = rewindDialogueLog(branched, 1);
    expect(rewoundExplicit).toHaveLength(1);
    expect(rewoundExplicit[0].choiceTaken).toBeUndefined();
    const rewoundDefault = rewindDialogueLog(branched);
    expect(rewoundDefault).toHaveLength(1);
    expect(rewoundDefault[0].choiceTaken).toBeUndefined();

    const key = buildVnGameKey('Gece Vardiyası', 'scene_1');
    expect(buildVnSaveStorageKey(key).startsWith('talebound_vn_saves_')).toBe(true);
    expect(buildVnReadStorageKey(key).startsWith('talebound_vn_read_')).toBe(true);

    const parsed = parseVnSaveSlots(
      JSON.stringify({
        0: {
          slot: 0,
          autoSave: true,
          sceneId: 'scene_2',
          sceneIndex: 1,
          activeAudioId: null,
          history: [],
          dialogueLog: log,
          variables: {auto: true},
          excerpt: 'Oto kayıt',
          speaker: 'Ela',
          savedAt: 1735000005000,
        },
        1: {
          slot: 1,
          sceneId: 'scene_2',
          sceneIndex: 1,
          activeAudioId: 'bgm_1',
          history: [{sceneIndex: 0, audioAssetId: null, variables: {score: 1}, dialogueLogLength: 1}],
          dialogueLog: log,
          variables: {score: 3, keyFound: true},
          excerpt: 'Son sahneye doğru...',
          speaker: 'Ela',
          savedAt: 1735000000000,
        },
      }),
    );
    expect(parsed[1]?.sceneId).toBe('scene_2');
    expect(parsed[1]?.variables.score).toBe(3);
    expect(parsed[1]?.variables.keyFound).toBe(true);
    expect(parsed[1]?.history[0]?.variables.score).toBe(1);
    expect(parsed[VN_AUTO_SAVE_SLOT]?.autoSave).toBe(true);
    expect(getLatestSaveSlot(parsed)?.slot).toBe(VN_AUTO_SAVE_SLOT);
  });

  it('validates save JSON import envelopes and rejects corrupted, oversized, wrong-game, or bad-scene files', () => {
    expect(buildSaveFileName('Örnek Oyun!', 1)).toBe('ornek-oyun-save-001.json');
    expect(buildSaveFileName('Örnek Oyun!', VN_AUTO_SAVE_SLOT)).toBe('ornek-oyun-save-auto.json');

    const env = buildSaveFileEnvelope(
      {
        slot: 1,
        saveName: 'Giriş',
        sceneId: 'scene_1',
        sceneIndex: 0,
        activeAudioId: null,
        dialogueCompleted: true,
        history: [],
        dialogueLog: [],
        variables: {trust: 5},
        speaker: 'Ela',
        excerpt: 'Başlangıç',
        savedAt: 1735000000000,
      },
      'game_alpha',
      'Örnek Oyun',
      '1.0.0',
    );
    const valid = validateAndParseSaveFile(JSON.stringify(env), 'game_alpha', [
      {id: 'scene_1'},
      {id: 'scene_2'},
    ]);
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.slotData.variables.trust).toBe(5);
      expect(valid.slotData.dialogueCompleted).toBe(true);
    }

    expect(
      validateAndParseSaveFile('{bad json', 'game_alpha', [{id: 'scene_1'}]).ok,
    ).toBe(false);

    expect(
      validateAndParseSaveFile(JSON.stringify(env), 'game_beta', [{id: 'scene_1'}]),
    ).toMatchObject({ok: false, errorCode: 'wrong-game'});

    expect(
      validateAndParseSaveFile(JSON.stringify({...env, formatVersion: 2}), 'game_alpha', [
        {id: 'scene_1'},
      ]),
    ).toMatchObject({ok: false, errorCode: 'unsupported-version'});

    expect(
      validateAndParseSaveFile(JSON.stringify(env), 'game_alpha', [{id: 'other_scene'}]),
    ).toMatchObject({ok: false, errorCode: 'invalid-scene'});

    expect(
      validateAndParseSaveFile('x'.repeat(VN_MAX_SAVE_FILE_BYTES + 1), 'game_alpha', [
        {id: 'scene_1'},
      ]),
    ).toMatchObject({ok: false, errorCode: 'too-large'});
  });

  it('resolves non-generic gameId via storyUid/gameKey and allocates import slots cleanly', () => {
    expect(
      resolveVnGameId({projectId: 'active-project', storyUid: 'story_alpha_1'}, 'fallback_k'),
    ).toBe('story_alpha_1');
    expect(resolveVnGameId({projectId: 'active-project'}, 'fallback_k')).toBe('fallback_k');
    expect(resolveVnGameId({projectId: 'default'}, 'fallback_k')).toBe('fallback_k');
    expect(resolveVnGameId({projectId: 'custom_proj_99'}, 'fallback_k')).toBe('custom_proj_99');

    const emptySlots = {};
    expect(findAvailableImportSlot(emptySlots, 3)).toBe(3);

    const occupied3 = {3: {} as never};
    expect(findAvailableImportSlot(occupied3, 3)).toBe(1);

    const allFull = {
      1: {} as never,
      2: {} as never,
      3: {} as never,
      4: {} as never,
      5: {} as never,
      6: {} as never,
    };
    expect(findAvailableImportSlot(allFull, 4)).toBeNull();
    expect(resolveFallbackOverwriteSlot(4)).toBe(4);
    expect(resolveFallbackOverwriteSlot(0)).toBe(1);
    expect(resolveFallbackOverwriteSlot(99)).toBe(1);
  });
});

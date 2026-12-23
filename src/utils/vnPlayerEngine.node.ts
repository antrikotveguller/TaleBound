import assert from 'node:assert/strict';
import test from 'node:test';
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
  getLatestSaveSlot,
  parseVnSaveSlots,
  resolveTextSpeedMs,
  validateAndParseSaveFile,
  VN_AUTO_SAVE_SLOT,
  VN_MAX_SAVE_FILE_BYTES,
  VN_POST_COMPLETE_GUARD_MS,
} from './vnPlayerEngine';

test('filterPlayableChoices rejects blank labels even when targetSceneId is set', () => {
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
  assert.deepEqual(
    filterPlayableChoices(choices, 'tr', 'tr', {}).map((c) => c.id),
    ['c_valid'],
  );
  assert.deepEqual(
    filterPlayableChoices(choices, 'tr', 'tr', {hasKey: true}).map((c) => c.id),
    ['c_valid', 'c_cond_fail'],
  );
});

test('variable effects and conditions evaluate deterministically without prototype pollution', () => {
  let vars = applyVariableEffects({}, [
    {variable: 'trust', op: 'set', value: 2},
    {variable: 'metGuide', op: 'toggle'},
  ]);
  vars = applyVariableEffects(vars, [
    {variable: 'trust', op: 'add', value: 3},
    {variable: '__proto__', op: 'set', value: 'hacked'},
  ]);
  assert.equal(vars.trust, 5);
  assert.equal(evaluateVariableCondition(vars, {variable: 'trust', operator: 'gte', value: 5}), true);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});

test('evaluateAdvanceInput separates typing completion from line advance and blocks double-clicks', () => {
  assert.equal(
    evaluateAdvanceInput({
      isDialogueVisible: true,
      isTyping: true,
      hasChoices: false,
      nowMs: 1000,
      lastCompletedAtMs: 0,
      eventDetail: 1,
    }),
    'complete',
  );
  assert.equal(
    evaluateAdvanceInput({
      isDialogueVisible: true,
      isTyping: false,
      hasChoices: false,
      nowMs: 1050,
      lastCompletedAtMs: 1000,
      eventDetail: 1,
    }),
    'ignore',
  );
  assert.equal(
    evaluateAdvanceInput({
      isDialogueVisible: true,
      isTyping: false,
      hasChoices: false,
      nowMs: 1000 + VN_POST_COMPLETE_GUARD_MS + 10,
      lastCompletedAtMs: 1000,
      eventDetail: 1,
    }),
    'advance',
  );
});

test('save slots, dialogue logs, speed presets, and storage keys isolate cleanly', () => {
  assert.equal(resolveTextSpeedMs('instant', 34), 0);
  const key = buildVnGameKey('Gece Vardiyası', 'scene_1');
  assert.equal(buildVnSaveStorageKey(key).startsWith('talebound_vn_saves_'), true);
  assert.equal(buildVnReadStorageKey(key).startsWith('talebound_vn_read_'), true);
  const log = appendDialogueLog([], {id: '1', sceneId: 's1', speaker: 'Ela', text: 'Selam'});
  assert.equal(log.length, 1);
  const parsed = parseVnSaveSlots(
    JSON.stringify({
      0: {slot: 0, autoSave: true, sceneId: 's1', sceneIndex: 0, activeAudioId: null, history: [], dialogueLog: log, variables: {auto: true}, excerpt: 'Oto', speaker: 'Ela', savedAt: 20},
      1: {slot: 1, sceneId: 's1', sceneIndex: 0, activeAudioId: null, history: [], dialogueLog: log, variables: {x: 1}, excerpt: 'Selam', speaker: 'Ela', savedAt: 10},
    }),
  );
  assert.equal(parsed[1]?.variables.x, 1);
  assert.equal(parsed[VN_AUTO_SAVE_SLOT]?.autoSave, true);
  assert.equal(getLatestSaveSlot(parsed)?.slot, VN_AUTO_SAVE_SLOT);
});

test('buildSaveFileEnvelope and validateAndParseSaveFile enforce gameId, version, size, scene, and forbidden keys', () => {
  const slotData = {
    slot: 2,
    saveName: 'Köprü Önü',
    sceneId: 'scene_bridge',
    sceneIndex: 1,
    activeAudioId: null,
    dialogueCompleted: true,
    history: [],
    dialogueLog: [],
    variables: {hasKey: true},
    speaker: 'Ela',
    excerpt: 'Köprüye ulaştın.',
    savedAt: 1735000000000,
  };
  assert.equal(buildSaveFileName('Gece Vardiyası', 2), 'gece-vardiyasi-save-002.json');
  assert.equal(buildSaveFileName('Gece Vardiyası', 0), 'gece-vardiyasi-save-auto.json');

  const envelope = buildSaveFileEnvelope(slotData, 'proj_123', 'Gece Vardiyası', '1.0.0');
  const ok = validateAndParseSaveFile(JSON.stringify(envelope), 'proj_123', [
    {id: 'scene_start'},
    {id: 'scene_bridge'},
  ]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.slotData.dialogueCompleted, true);
    assert.equal(ok.slotData.saveName, 'Köprü Önü');
  }

  assert.equal(
    validateAndParseSaveFile(JSON.stringify(envelope), 'other_game', [
      {id: 'scene_start'},
      {id: 'scene_bridge'},
    ]).ok,
    false,
  );
  assert.equal(
    validateAndParseSaveFile(JSON.stringify({...envelope, formatVersion: 99}), 'proj_123', [
      {id: 'scene_start'},
      {id: 'scene_bridge'},
    ]).ok,
    false,
  );
  assert.equal(
    validateAndParseSaveFile(JSON.stringify(envelope), 'proj_123', [{id: 'scene_only_other'}]).ok,
    false,
  );
  assert.equal(
    validateAndParseSaveFile('{"__proto__":{"polluted":true}}', 'proj_123', [
      {id: 'scene_bridge'},
    ]).ok,
    false,
  );
  assert.equal(
    validateAndParseSaveFile('a'.repeat(VN_MAX_SAVE_FILE_BYTES + 10), 'proj_123', [
      {id: 'scene_bridge'},
    ]).ok,
    false,
  );
});

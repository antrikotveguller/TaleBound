import {resolveCoreUiFallback} from '../i18n/languageDetection';
import {
  APP_IDENTITY_ICON_FOLDER,
  collectAppIdentityAssetIds,
  countAppIdentityAssetUsages,
} from './appIdentity';
import {
  AssetMeta,
  CoreUiLanguageCode,
  LanguageCode,
  SceneChoice,
  SceneItem,
  StageLocation,
  TaleboundProject,
  UiLanguageCode,
} from '../types/project';

export const DEFAULT_MEDIA_FOLDERS = ['backgrounds', 'characters', 'audio', 'misc'] as const;

export const BUILTIN_STAGE_LOCATIONS: StageLocation[] = [
  {id: 'loc_left', path: 'konumlar/sol', label: 'Sol', x: 20, y: 58, isBuiltIn: true},
  {id: 'loc_center', path: 'konumlar/orta', label: 'Orta', x: 50, y: 58, isBuiltIn: true},
  {id: 'loc_right', path: 'konumlar/sag', label: 'Sağ', x: 80, y: 58, isBuiltIn: true},
  {id: 'loc_front', path: 'konumlar/on-plan', label: 'Ön Plan', x: 50, y: 68, isBuiltIn: true},
  {id: 'loc_back', path: 'konumlar/arka-plan', label: 'Arka Plan', x: 50, y: 42, isBuiltIn: true},
  {id: 'loc_off_left', path: 'konumlar/disari-sol', label: 'Sol Dışı', x: 0, y: 58, isBuiltIn: true},
  {id: 'loc_off_right', path: 'konumlar/disari-sag', label: 'Sağ Dışı', x: 100, y: 58, isBuiltIn: true},
];

const LOCATION_LABELS: Record<Exclude<CoreUiLanguageCode, 'tr'> | 'az', Record<string, string>> = {
  az: {
    loc_left: 'Sol',
    loc_center: 'Mərkəz',
    loc_right: 'Sağ',
    loc_front: 'Ön plan',
    loc_back: 'Arxa plan',
    loc_off_left: 'Səhnədən kənar (Sol)',
    loc_off_right: 'Səhnədən kənar (Sağ)',
  },
  en: {
    loc_left: 'Left',
    loc_center: 'Center',
    loc_right: 'Right',
    loc_front: 'Foreground',
    loc_back: 'Background',
    loc_off_left: 'Offstage Left',
    loc_off_right: 'Offstage Right',
  },
  es: {
    loc_left: 'Izquierda',
    loc_center: 'Centro',
    loc_right: 'Derecha',
    loc_front: 'Primer plano',
    loc_back: 'Fondo',
    loc_off_left: 'Fuera izquierda',
    loc_off_right: 'Fuera derecha',
  },
  ja: {
    loc_left: '左',
    loc_center: '中央',
    loc_right: '右',
    loc_front: '前景',
    loc_back: '背景',
    loc_off_left: '画面外・左',
    loc_off_right: '画面外・右',
  },
  fr: {
    loc_left: 'Gauche',
    loc_center: 'Centre',
    loc_right: 'Droite',
    loc_front: 'Premier plan',
    loc_back: 'Arrière-plan',
    loc_off_left: 'Hors scène gauche',
    loc_off_right: 'Hors scène droite',
  },
  ru: {
    loc_left: 'Слева',
    loc_center: 'По центру',
    loc_right: 'Справа',
    loc_front: 'Передний план',
    loc_back: 'Задний план',
    loc_off_left: 'За сценой слева',
    loc_off_right: 'За сценой справа',
  },
};

export function getLocalizedLocationLabel(loc: StageLocation, uiLanguage: UiLanguageCode): string {
  const clean = typeof uiLanguage === 'string' ? uiLanguage.trim().toLowerCase() : 'en';
  if (!loc.isBuiltIn) return loc.label;
  if (clean === 'az' || clean.startsWith('az-latn') || clean === 'az-az') {
    return LOCATION_LABELS.az[loc.id] ?? loc.label;
  }
  const coreLang = resolveCoreUiFallback(uiLanguage);
  if (coreLang === 'tr') return loc.label;
  return LOCATION_LABELS[coreLang]?.[loc.id] ?? LOCATION_LABELS.en[loc.id] ?? loc.label;
}

export function getAllStageLocations(project: Pick<TaleboundProject, 'locations'> | null | undefined): StageLocation[] {
  const custom = Array.isArray(project?.locations)
    ? project.locations.filter((loc) => !loc.isBuiltIn && !BUILTIN_STAGE_LOCATIONS.some((b) => b.id === loc.id))
    : [];
  return [...BUILTIN_STAGE_LOCATIONS, ...custom];
}

export function toTurkishSafeSlug(text: string): string {
  return text
    .trim()
    .toLocaleLowerCase('tr')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeVirtualFolderPath(rawPath: string): string {
  const cleaned = rawPath
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map((segment) => toTurkishSafeSlug(segment))
    .filter(Boolean)
    .join('/');
  return cleaned || 'misc';
}

export function normalizeLocationPath(rawPath: string): string {
  const cleaned = normalizeVirtualFolderPath(rawPath);
  if (cleaned.startsWith('konumlar/') || cleaned.startsWith('locations/')) {
    return cleaned;
  }
  return `konumlar/${cleaned}`;
}

export function getProjectMediaFolders(project: Pick<TaleboundProject, 'mediaFolders' | 'assetFolders'> | null | undefined): string[] {
  const set = new Set<string>(DEFAULT_MEDIA_FOLDERS);
  if (Array.isArray(project?.mediaFolders)) {
    for (const folder of project.mediaFolders) {
      if (typeof folder === 'string' && folder.trim()) {
        set.add(normalizeVirtualFolderPath(folder));
      }
    }
  }
  if (project?.assetFolders && typeof project.assetFolders === 'object') {
    for (const folder of Object.values(project.assetFolders)) {
      if (typeof folder === 'string' && folder.trim()) {
        set.add(normalizeVirtualFolderPath(folder));
      }
    }
  }
  return Array.from(set);
}

export function inferAssetFolder(
  meta: Pick<AssetMeta, 'assetId' | 'kind'>,
  project: TaleboundProject | null | undefined,
): string {
  const explicit = project?.assetFolders?.[meta.assetId];
  if (explicit) return normalizeVirtualFolderPath(explicit);
  if (meta.kind === 'audio') return 'audio';
  if (!project) return 'misc';

  if (project.mainMenu.backgroundAssetId === meta.assetId || project.mainMenu.introAssetId === meta.assetId) {
    return 'backgrounds';
  }
  if (collectAppIdentityAssetIds(project.appIdentity).includes(meta.assetId)) {
    return APP_IDENTITY_ICON_FOLDER;
  }
  for (const scene of project.scenes) {
    if (scene.backgroundAssetId === meta.assetId) {
      return 'backgrounds';
    }
  }
  for (const scene of project.scenes) {
    if (scene.characters.some((ch) => ch.assetId === meta.assetId)) {
      return 'characters';
    }
  }
  return 'misc';
}

export function countAssetUsages(
  project: TaleboundProject | null | undefined,
  assetId: string,
): number {
  if (!project || !assetId) return 0;
  let count = 0;
  if (project.mainMenu.backgroundAssetId === assetId) count += 1;
  if (project.mainMenu.introAssetId === assetId) count += 1;
  if (project.mainMenu.musicAssetId === assetId) count += 1;
  count += countAppIdentityAssetUsages(project.appIdentity, assetId);
  for (const scene of project.scenes) {
    if (scene.backgroundAssetId === assetId) count += 1;
    if (scene.musicMode === 'custom' && scene.musicAssetId === assetId) count += 1;
    for (const ch of scene.characters) {
      if (ch.assetId === assetId) count += 1;
    }
  }
  return count;
}

export function buildAssetUsageCountMap(
  project: TaleboundProject | null | undefined,
): Map<string, number> {
  const counts = new Map<string, number>();
  if (!project) return counts;
  const inc = (id: string | null | undefined) => {
    if (!id) return;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  };
  inc(project.mainMenu.backgroundAssetId);
  inc(project.mainMenu.introAssetId);
  inc(project.mainMenu.musicAssetId);
  if (project.appIdentity) {
    inc(project.appIdentity.originalSourceAssetId);
    for (const id of Object.values(project.appIdentity.icons)) {
      inc(id);
    }
  }
  for (const scene of project.scenes) {
    inc(scene.backgroundAssetId);
    if (scene.musicMode === 'custom') {
      inc(scene.musicAssetId);
    }
    for (const ch of scene.characters) {
      inc(ch.assetId);
    }
  }
  return counts;
}

export function collectActiveProjectAssetIds(
  project: TaleboundProject | null | undefined,
): Set<string> {
  const ids = new Set<string>();
  if (!project) return ids;
  if (project.mainMenu.backgroundAssetId) ids.add(project.mainMenu.backgroundAssetId);
  if (project.mainMenu.introAssetId) ids.add(project.mainMenu.introAssetId);
  if (project.mainMenu.musicAssetId) ids.add(project.mainMenu.musicAssetId);
  for (const id of collectAppIdentityAssetIds(project.appIdentity)) {
    ids.add(id);
  }
  for (const scene of project.scenes) {
    if (scene.backgroundAssetId) ids.add(scene.backgroundAssetId);
    if (scene.musicMode === 'custom' && scene.musicAssetId) ids.add(scene.musicAssetId);
    for (const ch of scene.characters) {
      if (ch.assetId) ids.add(ch.assetId);
    }
  }
  return ids;
}

export function collectReferencedAssetIds(
  project: TaleboundProject | null | undefined,
): string[] {
  return Array.from(collectActiveProjectAssetIds(project));
}

export function collectVisibleProjectAssetIds(
  project: TaleboundProject | null | undefined,
): string[] {
  if (!project) return [];
  const ids = new Set<string>();
  if (project.mainMenu.backgroundAssetId) ids.add(project.mainMenu.backgroundAssetId);
  if (project.mainMenu.introAssetId) ids.add(project.mainMenu.introAssetId);
  if (project.mainMenu.musicAssetId) ids.add(project.mainMenu.musicAssetId);
  for (const id of collectAppIdentityAssetIds(project.appIdentity)) {
    ids.add(id);
  }

  const scenes = project.scenes;
  const activeIdx = project.selectedSceneId
    ? scenes.findIndex((s) => s.id === project.selectedSceneId)
    : 0;
  const idx = activeIdx >= 0 ? activeIdx : 0;
  const activeScene = scenes[idx];
  if (activeScene) {
    if (activeScene.backgroundAssetId) ids.add(activeScene.backgroundAssetId);
    for (const ch of activeScene.characters) {
      if (ch.assetId) ids.add(ch.assetId);
    }
    if (activeScene.musicMode === 'custom' && activeScene.musicAssetId) {
      ids.add(activeScene.musicAssetId);
    } else if (activeScene.musicMode === 'continue') {
      for (let i = idx - 1; i >= 0; i -= 1) {
        const prev = scenes[i];
        if (prev.musicMode === 'mute') break;
        if (prev.musicMode === 'custom' && prev.musicAssetId) {
          ids.add(prev.musicAssetId);
          break;
        }
      }
    }
  }
  return Array.from(ids);
}

export function slugifySceneSegment(text: string, fallback: string): string {
  const slug = toTurkishSafeSlug(text);
  return slug || fallback;
}

export interface SceneTreeEntry {
  scene: SceneItem;
  index: number;
  depth: number;
  virtualPath: string;
  parentScene: SceneItem | null;
  childCount: number;
}

export function buildSceneTree(scenes: SceneItem[]): SceneTreeEntry[] {
  const sceneMap = new Map(scenes.map((s) => [s.id, s]));
  const indexMap = new Map(scenes.map((s, idx) => [s.id, idx]));

  const childrenMap = new Map<string, SceneItem[]>();
  const roots: SceneItem[] = [];

  for (const scene of scenes) {
    const validParent =
      scene.parentId && scene.parentId !== scene.id && sceneMap.has(scene.parentId)
        ? scene.parentId
        : null;
    if (!validParent) {
      roots.push(scene);
    } else {
      const list = childrenMap.get(validParent) ?? [];
      list.push(scene);
      childrenMap.set(validParent, list);
    }
  }

  const result: SceneTreeEntry[] = [];
  const visited = new Set<string>();

  function visit(scene: SceneItem, depth: number, pathParts: string[]) {
    if (visited.has(scene.id)) return;
    visited.add(scene.id);

    const idx = indexMap.get(scene.id) ?? 0;
    const seg = slugifySceneSegment(scene.title, `sahne-${idx + 1}`);
    const nextParts = [...pathParts, seg];
    const children = childrenMap.get(scene.id) ?? [];

    result.push({
      scene,
      index: idx,
      depth,
      virtualPath: `sahneler/${nextParts.join('/')}`,
      parentScene: scene.parentId ? (sceneMap.get(scene.parentId) ?? null) : null,
      childCount: children.length,
    });

    for (const child of children) {
      visit(child, depth + 1, nextParts);
    }
  }

  for (const root of roots) {
    visit(root, 0, []);
  }

  // Safety pass in case any cyclic parentId pair was isolated
  for (const scene of scenes) {
    if (!visited.has(scene.id)) {
      visit(scene, 0, []);
    }
  }

  return result;
}

export function resolveChoiceLabel(
  choice: SceneChoice,
  activeLang: string,
  primaryLang: LanguageCode,
): string {
  if (activeLang !== primaryLang && choice.translations) {
    const tr = choice.translations[activeLang];
    if (typeof tr === 'string' && tr.trim().length > 0) {
      return tr;
    }
  }
  return choice.label;
}

export function resolveNextSceneAudio(
  currentAudioId: string | null,
  scene: SceneItem | null | undefined,
): string | null {
  if (!scene) return currentAudioId;
  if (scene.musicMode === 'mute') {
    return null;
  }
  if (scene.musicMode === 'custom') {
    return scene.musicAssetId ?? null;
  }
  return currentAudioId;
}

export interface ResolveNextSceneOptions {
  isChoice?: boolean;
}

export function resolveNextSceneIndex(
  scenes: SceneItem[],
  currentIndex: number,
  targetSceneId?: string | null,
  options?: ResolveNextSceneOptions,
): number | 'ended' {
  if (scenes.length === 0 || currentIndex < 0 || currentIndex >= scenes.length) {
    return 'ended';
  }

  // Choice clicks must resolve strictly to their explicit target or end safely;
  // an empty or dead target must never fall through to nextSceneId or adjacent scenes.
  if (options?.isChoice) {
    if (!targetSceneId || targetSceneId === '__end__') return 'ended';
    const choiceFound = scenes.findIndex((s) => s.id === targetSceneId);
    return choiceFound !== -1 ? choiceFound : 'ended';
  }

  if (typeof targetSceneId === 'string' && targetSceneId.trim().length > 0) {
    if (targetSceneId === '__end__') return 'ended';
    const found = scenes.findIndex((s) => s.id === targetSceneId);
    return found !== -1 ? found : 'ended';
  }

  const current = scenes[currentIndex];
  if (!current) return 'ended';
  if (current.nextSceneId === '__end__') return 'ended';
  if (current.nextSceneId) {
    const nextFound = scenes.findIndex((s) => s.id === current.nextSceneId);
    return nextFound !== -1 ? nextFound : 'ended';
  }

  // Child / branch scenes without an explicit nextSceneId end safely rather than leaking
  // sideways into sibling or unrelated branches.
  if (current.parentId) {
    return 'ended';
  }

  // Root scenes without explicit nextSceneId advance to the next root scene.
  for (let idx = currentIndex + 1; idx < scenes.length; idx += 1) {
    if (!scenes[idx]?.parentId) {
      return idx;
    }
  }
  return 'ended';
}

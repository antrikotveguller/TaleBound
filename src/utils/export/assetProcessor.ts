import type JSZip from 'jszip';
import type {AssetRecord, TaleboundProject, VisualEffectConfig} from '../../types/project';
import {
  buildCanonicalProcessedEffectKey,
  renderProcessedVisualBlob,
} from '../ditherCache';
import {isVisualEffectActive, normalizeVisualEffect} from '../ditherCatalog';
import {sanitizeExportZipAssetBase} from '../exportSecurity';
import {ENGINE_INTRO_LOGO_SRC} from '../introSequence';
import {blobToDataUrl, mimeTypeToExtension} from '../mediaProcessor';
import {getResolutionSpec} from '../resolution';

export function createExportAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('Export cancelled', 'AbortError');
  }
  const err = new Error('Export cancelled');
  err.name = 'AbortError';
  return err;
}

export function throwIfExportAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createExportAbortError();
  }
}

export function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function sanitizeZipAssetFileName(
  record: AssetRecord,
  usedAssetPaths?: Set<string>,
): string {
  const shortHash = record.assetId.replace(/[^a-zA-Z0-9]/g, '').slice(-8) || 'medya';
  const rawName = record.fileName || (record.kind === 'image' ? 'gorsel.png' : 'ses.mp3');
  const dotIdx = rawName.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? rawName.slice(0, dotIdx) : rawName;
  const base = sanitizeExportZipAssetBase(rawBase, 'dosya');
  const rawExt = dotIdx > 0 ? rawName.slice(dotIdx).toLowerCase().replace(/[^a-z0-9.]/g, '') : '';
  const canonicalMime = record.mimeType || record.blob?.type;
  const ext = canonicalMime
    ? mimeTypeToExtension(canonicalMime, record.kind)
    : rawExt || (record.kind === 'audio' ? '.mp3' : '.png');

  let candidate = `${shortHash}_${base}${ext}`;
  if (usedAssetPaths) {
    let counter = 2;
    while (usedAssetPaths.has(`assets/${candidate}`)) {
      candidate = `${shortHash}_${base}_${counter}${ext}`;
      counter += 1;
    }
    usedAssetPaths.add(`assets/${candidate}`);
  }
  return candidate;
}

export async function fetchEngineIntroLogoBlob(): Promise<Blob | null> {
  const candidates = new Set<string>([ENGINE_INTRO_LOGO_SRC]);
  if (typeof window !== 'undefined' && window.location?.href) {
    try {
      const cleanRel = ENGINE_INTRO_LOGO_SRC.replace(/^\/+/, '');
      candidates.add(new URL(cleanRel, window.location.href).href);
      candidates.add(new URL(ENGINE_INTRO_LOGO_SRC, window.location.origin).href);
    } catch {
      // ignore invalid URL resolution
    }
  }

  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.blob();
      }
    } catch {
      // try next candidate
    }
  }

  if (typeof document !== 'undefined') {
    for (const url of candidates) {
      try {
        const blob = await new Promise<Blob | null>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const c = document.createElement('canvas');
            const releaseCanvas = () => {
              c.width = 0;
              c.height = 0;
            };
            try {
              c.width = img.naturalWidth || img.width || 1;
              c.height = img.naturalHeight || img.height || 1;
              const ctx = c.getContext('2d');
              if (!ctx) {
                releaseCanvas();
                resolve(null);
                return;
              }
              ctx.drawImage(img, 0, 0);
              if (typeof c.toBlob === 'function') {
                c.toBlob((b) => {
                  releaseCanvas();
                  resolve(b);
                }, 'image/png');
              } else {
                releaseCanvas();
                resolve(null);
              }
            } catch {
              releaseCanvas();
              resolve(null);
            }
          };
          img.onerror = () => resolve(null);
          img.src = url;
        });
        if (blob) return blob;
      } catch {
        // continue to next fallback
      }
    }
  }

  return null;
}

export function collectEffectTaskAssetIds(project: TaleboundProject): Set<string> {
  const ids = new Set<string>();
  if (project.mainMenu.backgroundAssetId && isVisualEffectActive(project.mainMenu.backgroundEffect)) {
    ids.add(project.mainMenu.backgroundAssetId);
  }
  for (const scene of project.scenes) {
    if (scene.backgroundAssetId && isVisualEffectActive(scene.backgroundEffect)) {
      ids.add(scene.backgroundAssetId);
    }
    for (const ch of scene.characters) {
      if (ch.assetId && isVisualEffectActive(ch.effect)) {
        ids.add(ch.assetId);
      }
    }
  }
  return ids;
}

export async function bakeProcessedVisualsForExport(params: {
  project: TaleboundProject;
  recordMap: Map<string, AssetRecord>;
  mode: 'single-html' | 'zip-package';
  assetsFolder?: JSZip | null;
  usedZipAssetPaths?: Set<string>;
  signal?: AbortSignal;
}): Promise<Record<string, string>> {
  const {project, recordMap, mode, assetsFolder, usedZipAssetPaths, signal} = params;
  const resSpec = getResolutionSpec(project.resolution);
  const processedUrls: Record<string, string> = {};
  const tasks: {
    assetId: string | null;
    effect: VisualEffectConfig;
    isBackdrop: boolean;
  }[] = [];

  if (isVisualEffectActive(project.mainMenu.backgroundEffect)) {
    tasks.push({
      assetId: project.mainMenu.backgroundAssetId,
      effect: project.mainMenu.backgroundEffect!,
      isBackdrop: true,
    });
  }

  for (const scene of project.scenes) {
    if (isVisualEffectActive(scene.backgroundEffect)) {
      tasks.push({
        assetId: scene.backgroundAssetId,
        effect: scene.backgroundEffect!,
        isBackdrop: true,
      });
    }
    for (const ch of scene.characters) {
      if (ch.assetId && isVisualEffectActive(ch.effect)) {
        tasks.push({
          assetId: ch.assetId,
          effect: ch.effect!,
          isBackdrop: false,
        });
      }
    }
  }

  const remainingRefCounts = new Map<string, number>();
  for (const task of tasks) {
    if (task.assetId) {
      remainingRefCounts.set(task.assetId, (remainingRefCounts.get(task.assetId) ?? 0) + 1);
    }
  }

  let fxCounter = 0;
  try {
    for (let taskIdx = 0; taskIdx < tasks.length; taskIdx += 1) {
      throwIfExportAborted(signal);
      const task = tasks[taskIdx];
      if (task.assetId) {
        const nextCount = (remainingRefCounts.get(task.assetId) ?? 1) - 1;
        remainingRefCounts.set(task.assetId, nextCount);
      }

      const normalized = normalizeVisualEffect(task.effect);
      if (!isVisualEffectActive(normalized)) continue;

      const record = task.assetId ? recordMap.get(task.assetId) : undefined;
      if (task.assetId && !record) continue;

      const sourceKey =
        task.assetId ||
        `backdrop_${project.theme.genreId || 'dram'}_${project.theme.accentColor || '#E2A86B'}`;
      const pixelArt = Boolean(record?.pixelArt);
      const cacheKey = buildCanonicalProcessedEffectKey({
        sourceKey,
        effect: normalized,
        pixelArt,
      });

      if (!processedUrls[cacheKey]) {
        const bakedBlob = await renderProcessedVisualBlob({
          sourceBlob: record?.blob,
          fallbackBackdrop:
            !task.assetId && task.isBackdrop
              ? {
                  genreId: project.theme.genreId || 'dram',
                  accentColor: project.theme.accentColor || '#E2A86B',
                  width: Math.min(resSpec.width, 960),
                  height: Math.min(resSpec.height, 960),
                }
              : undefined,
          effect: normalized,
          pixelArt,
          signal,
        });
        throwIfExportAborted(signal);
        if (bakedBlob) {
          if (mode === 'single-html') {
            processedUrls[cacheKey] = await blobToDataUrl(bakedBlob);
          } else if (assetsFolder) {
            fxCounter += 1;
            let fxFileName = `fx_${fxCounter}.png`;
            while (usedZipAssetPaths?.has(`assets/${fxFileName}`)) {
              fxCounter += 1;
              fxFileName = `fx_${fxCounter}.png`;
            }
            usedZipAssetPaths?.add(`assets/${fxFileName}`);
            assetsFolder.file(fxFileName, bakedBlob, {compression: 'STORE'});
            processedUrls[cacheKey] = `assets/${fxFileName}`;
          }
        }
        if (taskIdx < tasks.length - 1) {
          await yieldToEventLoop();
        }
      }

      if (task.assetId && (remainingRefCounts.get(task.assetId) ?? 0) <= 0) {
        recordMap.delete(task.assetId);
      }
    }
  } finally {
    remainingRefCounts.clear();
    recordMap.clear();
  }
  return processedUrls;
}

import type JSZip from 'jszip';
import type {AssetRecord, TaleboundProject, VisualEffectConfig} from '../../types/project';
import {
  buildCanonicalProcessedEffectKey,
  renderProcessedVisualBlob,
} from '../ditherCache';
import {isVisualEffectActive, normalizeVisualEffect} from '../ditherCatalog';
import {sanitizeExportZipAssetBase} from '../exportSecurity';
import {getEngineIntroLogoCandidates} from '../introSequence';
import {blobToDataUrl, mimeTypeToExtension} from '../mediaProcessor';
import {getResolutionSpec} from '../resolution';

const PNG_MAGIC_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

async function isValidPngBlob(blob: Blob | null | undefined): Promise<boolean> {
  if (!blob || blob.size < PNG_MAGIC_BYTES.length) return false;
  const mime = (blob.type || '').toLowerCase();
  if (mime && !mime.startsWith('image/') && mime !== 'application/octet-stream') {
    return false;
  }
  try {
    const header = new Uint8Array(await blob.slice(0, PNG_MAGIC_BYTES.length).arrayBuffer());
    return PNG_MAGIC_BYTES.every((byte, index) => header[index] === byte);
  } catch {
    return false;
  }
}

function decodeBase64Bytes(base64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  const nodeBuf = Buffer.from(base64, 'base64');
  return new Uint8Array(nodeBuf.buffer, nodeBuf.byteOffset, nodeBuf.byteLength);
}

function pngDataUrlToBlob(dataUrl: string): Blob | null {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  try {
    const bytes = decodeBase64Bytes(match[1].replace(/\s+/g, ''));
    if (
      bytes.length < PNG_MAGIC_BYTES.length ||
      !PNG_MAGIC_BYTES.every((byte, index) => bytes[index] === byte)
    ) {
      return null;
    }
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    return new Blob([copy.buffer], {type: 'image/png'});
  } catch {
    return null;
  }
}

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
  folderPrefix = 'assets',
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

  const cleanPrefix = folderPrefix.replace(/^\/+|\/+$/g, '') || 'assets';
  let candidate = `${shortHash}_${base}${ext}`;
  if (usedAssetPaths) {
    let counter = 2;
    while (usedAssetPaths.has(`${cleanPrefix}/${candidate}`)) {
      candidate = `${shortHash}_${base}_${counter}${ext}`;
      counter += 1;
    }
    usedAssetPaths.add(`${cleanPrefix}/${candidate}`);
  }
  return candidate;
}

export async function fetchEngineIntroLogoBlob(): Promise<Blob | null> {
  const candidates = new Set<string>(getEngineIntroLogoCandidates());
  if (typeof window !== 'undefined' && window.location?.href) {
    for (const rawCandidate of Array.from(candidates)) {
      try {
        const cleanRel = rawCandidate.replace(/^\/+/, '');
        candidates.add(new URL(cleanRel, window.location.href).href);
        candidates.add(new URL(rawCandidate, window.location.origin).href);
      } catch {
        // ignore invalid URL resolution
      }
    }
  }

  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const contentType = (res.headers?.get?.('content-type') || '').toLowerCase();
      if (contentType && !contentType.startsWith('image/') && contentType !== 'application/octet-stream') {
        continue;
      }
      const blob = await res.blob();
      if (await isValidPngBlob(blob)) {
        return blob;
      }
    } catch {
      // try next candidate
    }
  }

  try {
    const inlineMod = await import('../../assets/talebound-intro-logo.png?inline');
    if (typeof inlineMod?.default === 'string') {
      const bundledBlob = pngDataUrlToBlob(inlineMod.default);
      if (bundledBlob) {
        return bundledBlob;
      }
    }
  } catch {
    // ignore dynamic import fallback error and try canvas fallback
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
        if (await isValidPngBlob(blob)) return blob;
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
  mode: 'single-html' | 'zip-package' | 'pwa-package';
  assetsFolder?: JSZip | null;
  assetUrlPrefix?: string;
  usedZipAssetPaths?: Set<string>;
  signal?: AbortSignal;
}): Promise<Record<string, string>> {
  const {project, recordMap, mode, assetsFolder, assetUrlPrefix, usedZipAssetPaths, signal} = params;
  const cleanUrlPrefix = (assetUrlPrefix || 'assets').replace(/^\/+|\/+$/g, '') || 'assets';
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
            while (usedZipAssetPaths?.has(`${cleanUrlPrefix}/${fxFileName}`)) {
              fxCounter += 1;
              fxFileName = `fx_${fxCounter}.png`;
            }
            usedZipAssetPaths?.add(`${cleanUrlPrefix}/${fxFileName}`);
            assetsFolder.file(fxFileName, bakedBlob, {compression: 'STORE'});
            processedUrls[cacheKey] = `${cleanUrlPrefix}/${fxFileName}`;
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

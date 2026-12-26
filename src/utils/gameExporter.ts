import type JSZip from 'jszip';
import {getAllAssetMetas, getAsset} from '../db/indexedDb';
import {loadJsZip} from './loadJsZip';
import type {AssetMeta, AssetRecord, TaleboundProject} from '../types/project';
import {verifyBlobMediaSignature} from './backupSecurityConfig';
import {
  bakeProcessedVisualsForExport,
  collectEffectTaskAssetIds,
  fetchEngineIntroLogoBlob,
  sanitizeZipAssetFileName,
  throwIfExportAborted,
  yieldToEventLoop,
} from './export/assetProcessor';
import {verifyExportPackageIntegrity} from './export/exportIntegrity';
import {
  buildExportStylesheetCss,
  buildGoogleFontsHeadTags,
} from './export/exportStyles';
import type {
  BuildStandaloneHtmlOptions,
  EmbeddedAssetEntry,
  ExportPackageOptions,
  ExportPackageResult,
  ExportSizeEstimate,
} from './export/exportTypes';
import {buildStandaloneGameHtml} from './export/htmlBuilder';
import {
  buildPwaClientScript,
  buildPwaHostingHeaders,
  buildPwaManifest,
  buildPwaOfflineHtml,
  buildPwaReadmeTxt,
  buildPwaServiceWorkerScript,
  buildSafePwaRootFolderName,
  buildSafePwaScopeSlug,
  createDefaultPwaExportConfig,
  type PwaIconAssetEntry,
  type PwaValidationReport,
  type PwaWebAppManifest,
  sanitizePwaCacheVersion,
  validatePwaPackage,
} from './export/pwaBuilder';
import {resolvePwaIconAssets} from './export/pwaIcons';
import {getFallbackExportSlug, resolveExportGameLanguage} from './export/runtimeLabels';
import {triggerBlobDownload} from './download';
import {buildExportRuntimeScript} from './exportRuntimeScript';
import {isSafeRuntimeMediaUrl, sanitizeUnicodeDownloadName} from './exportSecurity';
import {blobToDataUrl} from './mediaProcessor';
import {
  analyzeProjectForExport,
  type ExportValidationReport,
  validateProject,
} from './projectValidation';
import {collectReferencedAssetIds} from './virtualFs';
import {isVisualEffectActive} from './ditherCatalog';
import type {PwaExportConfig} from '../types/project';

export {
  buildExportStylesheetCss,
  buildGoogleFontsHeadTags,
  buildStandaloneGameHtml,
  collectReferencedAssetIds,
  sanitizeZipAssetFileName,
  verifyExportPackageIntegrity,
};
export type {
  BuildStandaloneHtmlOptions,
  ExportPackageOptions,
  ExportPackageResult,
  ExportSizeEstimate,
};

const RUNTIME_HTML_OVERHEAD_BYTES = 48_000;

export function estimateExportSizes(
  project: TaleboundProject,
  assetMetas: AssetMeta[],
): ExportSizeEstimate {
  const referencedIds = collectReferencedAssetIds(project);
  const metaMap = new Map(assetMetas.map((m) => [m.assetId, m]));

  let rawMediaBytes = 0;
  let base64MediaBytes = 0;

  for (const id of referencedIds) {
    const meta = metaMap.get(id);
    if (!meta) continue;
    rawMediaBytes += meta.size;
    base64MediaBytes += Math.ceil(meta.size / 3) * 4 + 40;
  }

  return {
    uniqueAssetCount: referencedIds.length,
    rawMediaBytes,
    estimatedSingleHtmlBytes: RUNTIME_HTML_OVERHEAD_BYTES + base64MediaBytes,
    estimatedZipBytes: RUNTIME_HTML_OVERHEAD_BYTES + rawMediaBytes,
  };
}

export function slugifyGameTitle(title: string, fallbackSlug = 'talebound-oyunu'): string {
  return sanitizeUnicodeDownloadName(title, fallbackSlug);
}

export async function auditProjectExportReadiness(
  project: TaleboundProject,
): Promise<ExportValidationReport> {
  const validatedProject = validateProject(project);
  const metas = await getAllAssetMetas();
  return analyzeProjectForExport(
    validatedProject,
    metas.map((m) => m.assetId),
  );
}

async function prepareAndExportGamePackage(
  project: TaleboundProject,
  mode: 'single-html' | 'zip-package',
  options?: ExportPackageOptions,
): Promise<ExportPackageResult> {
  const signal = options?.signal;
  throwIfExportAborted(signal);

  const validatedProject = validateProject(project);
  // Preserve extended preset game languages (es/fr/de/it/pt/ru/ja/ko/ar) in export runtime
  const exportGameLanguage = resolveExportGameLanguage(project.gameLanguage);
  const projectForExport: TaleboundProject = {
    ...validatedProject,
    gameLanguage: exportGameLanguage as TaleboundProject['gameLanguage'],
  };

  const uniqueIds = collectReferencedAssetIds(projectForExport);
  const effectAssetIds = collectEffectTaskAssetIds(projectForExport);
  const assetsMap: Record<string, EmbeddedAssetEntry> = {};
  const recordMap = new Map<string, AssetRecord>();
  const encodedByHash = new Map<string, string>();
  const zipPathByHash = new Map<string, string>();
  const availableAssetIds: string[] = [];
  const missingAssetIds: string[] = [];
  const JSZipCtor = mode === 'zip-package' ? await loadJsZip() : null;
  const zip = JSZipCtor ? new JSZipCtor() : null;
  const assetsFolder = zip ? zip.folder('assets') : null;
  const usedZipAssetPaths = new Set<string>();

  try {
    for (let i = 0; i < uniqueIds.length; i += 1) {
      throwIfExportAborted(signal);
      const id = uniqueIds[i];
      const record = await getAsset(id);
      if (!record) {
        missingAssetIds.push(id);
        continue;
      }

      // Verify binary magic bytes & MIME before embedding into player export
      await verifyBlobMediaSignature(
        record.blob,
        record.mimeType || record.blob.type,
        record.kind,
        record.fileName || id,
      );

      if (effectAssetIds.has(id)) {
        recordMap.set(id, record);
      }
      availableAssetIds.push(id);
      const hashKey = record.contentHash ? `${record.kind}:${record.contentHash}` : '';

      if (mode === 'single-html') {
        let dataUrl = hashKey ? encodedByHash.get(hashKey) : undefined;
        if (!dataUrl) {
          dataUrl = await blobToDataUrl(record.blob);
          if (!isSafeRuntimeMediaUrl(dataUrl, record.kind)) {
            throw new Error(`Dışa aktarma için güvenli Data URI üretilemedi (${record.fileName || id}).`);
          }
          if (hashKey) {
            encodedByHash.set(hashKey, dataUrl);
          }
        }
        assetsMap[id] = {
          url: dataUrl,
          pixelArt: Boolean(record.pixelArt),
        };
      } else {
        let relUrl = hashKey ? zipPathByHash.get(hashKey) : undefined;
        if (!relUrl) {
          const safeName = sanitizeZipAssetFileName(record, usedZipAssetPaths);
          assetsFolder?.file(safeName, record.blob, {compression: 'STORE'});
          relUrl = `assets/${safeName}`;
          if (hashKey) {
            zipPathByHash.set(hashKey, relUrl);
          }
        }
        assetsMap[id] = {
          url: relUrl,
          pixelArt: Boolean(record.pixelArt),
        };
      }

      if (i > 0 && i % 4 === 0) {
        await yieldToEventLoop();
      }
    }

    throwIfExportAborted(signal);
    const report = analyzeProjectForExport(projectForExport, availableAssetIds);

    const processedUrlsMap = await bakeProcessedVisualsForExport({
      project: projectForExport,
      recordMap,
      mode,
      assetsFolder,
      usedZipAssetPaths,
      signal,
    });

    throwIfExportAborted(signal);
    const engineLogoBlob = await fetchEngineIntroLogoBlob();
    let engineLogoSrc = '';
    if (mode === 'single-html') {
      if (engineLogoBlob) {
        const logoDataUrl = await blobToDataUrl(engineLogoBlob);
        engineLogoSrc = isSafeRuntimeMediaUrl(logoDataUrl, 'image') ? logoDataUrl : '';
      }
    } else if (engineLogoBlob && assetsFolder) {
      let logoFileName = 'talebound-engine-logo.png';
      let logoIdx = 2;
      while (usedZipAssetPaths.has(`assets/${logoFileName}`)) {
        logoFileName = `talebound-engine-logo_${logoIdx}.png`;
        logoIdx += 1;
      }
      usedZipAssetPaths.add(`assets/${logoFileName}`);
      assetsFolder.file(logoFileName, engineLogoBlob, {compression: 'STORE'});
      engineLogoSrc = `assets/${logoFileName}`;
    }

    const cssText = mode === 'zip-package' ? buildExportStylesheetCss() : undefined;
    const runtimeJs = mode === 'zip-package' ? buildExportRuntimeScript() : undefined;

    throwIfExportAborted(signal);
    const html = buildStandaloneGameHtml(
      projectForExport,
      assetsMap,
      engineLogoSrc,
      processedUrlsMap,
      {
        mode,
        offlineStrict: Boolean(options?.offlineStrict),
        externalCssHref: mode === 'zip-package' ? './styles.css' : undefined,
        externalScriptSrc: mode === 'zip-package' ? './runtime.js' : undefined,
      },
    );

    if (mode === 'zip-package' && zip && cssText !== undefined && runtimeJs !== undefined) {
      zip.file('styles.css', cssText, {compression: 'DEFLATE'});
      zip.file('runtime.js', runtimeJs, {compression: 'DEFLATE'});
      zip.file('index.html', html, {compression: 'DEFLATE'});
    }

    verifyExportPackageIntegrity({
      mode,
      html,
      runtimeJs,
      stylesCss: cssText,
      assetsMap,
      processedUrlsMap,
      engineLogoSrc,
      zip,
      missingAssetIds,
      strictMissingAssets: options?.strictMissingAssets,
      skipFullPayloadReparse: true,
    });

    recordMap.clear();
    encodedByHash.clear();
    zipPathByHash.clear();
    usedZipAssetPaths.clear();

    throwIfExportAborted(signal);
    const fallbackSlug = getFallbackExportSlug(projectForExport.gameLanguage);
    const slug = slugifyGameTitle(projectForExport.mainMenu.gameTitle, fallbackSlug);

    if (mode === 'single-html') {
      const htmlBlob = new Blob([html], {type: 'text/html;charset=utf-8'});
      triggerBlobDownload(htmlBlob, `${slug}.html`);
    } else if (zip) {
      const zipBlob = await zip.generateAsync({type: 'blob', streamFiles: true});
      throwIfExportAborted(signal);
      triggerBlobDownload(zipBlob, `${slug}.zip`);
    }

    return {report, missingAssetIds};
  } finally {
    recordMap.clear();
    encodedByHash.clear();
    zipPathByHash.clear();
    usedZipAssetPaths.clear();
  }
}

export async function exportSingleHtmlGame(
  project: TaleboundProject,
  options?: ExportPackageOptions,
): Promise<ExportPackageResult> {
  return prepareAndExportGamePackage(project, 'single-html', options);
}

export async function exportZipGamePackage(
  project: TaleboundProject,
  options?: ExportPackageOptions,
): Promise<ExportPackageResult> {
  return prepareAndExportGamePackage(project, 'zip-package', options);
}

export interface BuildPwaGamePackageOptions extends ExportPackageOptions {
  /** Override IndexedDB asset lookup (used in automated Node tests). */
  getAssetRecord?: (assetId: string) => Promise<AssetRecord | undefined>;
  /** Override engine intro logo loader (used in automated Node tests). */
  getEngineIntroLogoBlob?: () => Promise<Blob | null>;
  /** Override ZIP root folder name (sanitized). */
  rootFolderName?: string;
}

export interface BuildPwaGamePackageResult {
  zip: JSZip;
  rootFolderName: string;
  manifest: PwaWebAppManifest;
  validation: PwaValidationReport;
  report: ExportValidationReport;
  missingAssetIds: string[];
  icons: PwaIconAssetEntry[];
  files: string[];
}

export interface PwaExportPackageResult extends ExportPackageResult {
  rootFolderName: string;
  validation: PwaValidationReport;
}

function collectPwaEffectTaskPresence(project: TaleboundProject): boolean {
  if (isVisualEffectActive(project.mainMenu.backgroundEffect)) {
    return true;
  }
  for (const scene of project.scenes) {
    if (isVisualEffectActive(scene.backgroundEffect)) return true;
    for (const ch of scene.characters) {
      if (isVisualEffectActive(ch.effect)) return true;
    }
  }
  return false;
}

function removeEmptyZipDirs(zip: JSZip, prefix: string): void {
  const dirs = Object.keys(zip.files)
    .filter((k) => k.startsWith(prefix) && zip.files[k].dir)
    .sort((a, b) => b.length - a.length);
  for (const dir of dirs) {
    const hasChildFile = Object.keys(zip.files).some(
      (k) => k !== dir && k.startsWith(dir) && !zip.files[k].dir,
    );
    if (!hasChildFile) {
      zip.remove(dir);
    }
  }
}

export async function buildPwaGamePackage(
  project: TaleboundProject,
  rawConfig?: PwaExportConfig,
  options?: BuildPwaGamePackageOptions,
): Promise<BuildPwaGamePackageResult> {
  const signal = options?.signal;
  throwIfExportAborted(signal);

  const loadAsset =
    options?.getAssetRecord ?? (async (assetId: string) => (await getAsset(assetId)) ?? undefined);
  const loadEngineLogo = options?.getEngineIntroLogoBlob ?? fetchEngineIntroLogoBlob;

  const validatedProject = validateProject(project);
  const exportGameLanguage = resolveExportGameLanguage(project.gameLanguage);
  const projectForExport: TaleboundProject = {
    ...validatedProject,
    gameLanguage: exportGameLanguage as TaleboundProject['gameLanguage'],
  };

  const baseConfig = rawConfig ?? createDefaultPwaExportConfig(projectForExport, 'standalone');
  const config: PwaExportConfig = {
    ...baseConfig,
    cacheVersion: sanitizePwaCacheVersion(baseConfig.cacheVersion, 'v1'),
    maxCacheMb: Math.max(5, Math.min(500, Math.round(baseConfig.maxCacheMb || 40))),
  };

  const fallbackSlug = getFallbackExportSlug(projectForExport.gameLanguage);
  const rootFolderName = buildSafePwaRootFolderName(
    options?.rootFolderName ||
      projectForExport.appIdentity?.appName ||
      projectForExport.mainMenu.gameTitle,
    fallbackSlug || 'MyVisualNovel',
  );

  const uniqueIds = collectReferencedAssetIds(projectForExport);
  const effectAssetIds = collectEffectTaskAssetIds(projectForExport);
  const assetsMap: Record<string, EmbeddedAssetEntry> = {};
  const recordMap = new Map<string, AssetRecord>();
  const zipPathByHash = new Map<string, string>();
  const availableAssetIds: string[] = [];
  const missingAssetIds: string[] = [];
  const imageFiles: string[] = [];
  const audioFiles: string[] = [];
  const fontFiles: string[] = [];
  const usedZipAssetPaths = new Set<string>();
  let rawMediaBytes = 0;

  const JSZipCtor = await loadJsZip();
  const zip = new JSZipCtor();
  const rootFolder = zip.folder(rootFolderName)!;
  let imagesFolder: JSZip | null = null;
  let audioFolder: JSZip | null = null;

  const ensureImagesFolder = () => {
    if (!imagesFolder) {
      imagesFolder = rootFolder.folder('assets/images');
    }
    return imagesFolder!;
  };
  const ensureAudioFolder = () => {
    if (!audioFolder) {
      audioFolder = rootFolder.folder('assets/audio');
    }
    return audioFolder!;
  };

  try {
    for (let i = 0; i < uniqueIds.length; i += 1) {
      throwIfExportAborted(signal);
      const id = uniqueIds[i];
      const record = await loadAsset(id);
      if (!record) {
        missingAssetIds.push(id);
        continue;
      }

      await verifyBlobMediaSignature(
        record.blob,
        record.mimeType || record.blob.type,
        record.kind,
        record.fileName || id,
      );

      if (effectAssetIds.has(id)) {
        recordMap.set(id, record);
      }
      availableAssetIds.push(id);
      rawMediaBytes += record.size || record.blob.size || 0;

      const folderPrefix = record.kind === 'audio' ? 'assets/audio' : 'assets/images';
      const hashKey = record.contentHash ? `${record.kind}:${record.contentHash}` : '';
      let relUrl = hashKey ? zipPathByHash.get(hashKey) : undefined;
      if (!relUrl) {
        const safeName = sanitizeZipAssetFileName(record, usedZipAssetPaths, folderPrefix);
        const targetFolder = record.kind === 'audio' ? ensureAudioFolder() : ensureImagesFolder();
        targetFolder.file(safeName, record.blob, {compression: 'STORE'});
        relUrl = `${folderPrefix}/${safeName}`;
        if (record.kind === 'audio') {
          audioFiles.push(relUrl);
        } else {
          imageFiles.push(relUrl);
        }
        if (hashKey) {
          zipPathByHash.set(hashKey, relUrl);
        }
      }
      assetsMap[id] = {
        url: relUrl,
        pixelArt: Boolean(record.pixelArt),
      };

      if (i > 0 && i % 4 === 0) {
        await yieldToEventLoop();
      }
    }

    throwIfExportAborted(signal);
    const report = analyzeProjectForExport(projectForExport, availableAssetIds);

    const hasFx = collectPwaEffectTaskPresence(projectForExport);
    const fxFolder = hasFx ? ensureImagesFolder() : null;
    const processedUrlsMap = await bakeProcessedVisualsForExport({
      project: projectForExport,
      recordMap,
      mode: 'pwa-package',
      assetsFolder: fxFolder,
      assetUrlPrefix: 'assets/images',
      usedZipAssetPaths,
      signal,
    });
    for (const fxUrl of Object.values(processedUrlsMap)) {
      if (fxUrl && !imageFiles.includes(fxUrl)) {
        imageFiles.push(fxUrl);
      }
    }

    throwIfExportAborted(signal);
    const engineLogoBlob = await loadEngineLogo();
    let engineLogoSrc = '';
    if (engineLogoBlob) {
      let logoFileName = 'talebound-engine-logo.png';
      let logoIdx = 2;
      while (usedZipAssetPaths.has(`assets/images/${logoFileName}`)) {
        logoFileName = `talebound-engine-logo_${logoIdx}.png`;
        logoIdx += 1;
      }
      const logoRelPath = `assets/images/${logoFileName}`;
      usedZipAssetPaths.add(logoRelPath);
      ensureImagesFolder().file(logoFileName, engineLogoBlob, {compression: 'STORE'});
      engineLogoSrc = logoRelPath;
      imageFiles.push(logoRelPath);
    }

    throwIfExportAborted(signal);
    const resolvedIcons = await resolvePwaIconAssets({
      project: projectForExport,
      getAssetRecord: loadAsset,
      engineLogoBlob,
    });
    const iconEntries: PwaIconAssetEntry[] = [];
    const iconsFolder = resolvedIcons.length > 0 ? rootFolder.folder('assets/icons') : null;
    for (const resolved of resolvedIcons) {
      const fileName = resolved.entry.path.replace(/^assets\/icons\//, '');
      iconsFolder?.file(fileName, resolved.blob, {compression: 'STORE'});
      iconEntries.push(resolved.entry);
    }

    const manifest = buildPwaManifest({
      project: projectForExport,
      config,
      icons: iconEntries,
    });
    const manifestJson = JSON.stringify(manifest, null, 2);

    const offlineStrict = Boolean(options?.offlineStrict || config.offlineStrictFonts);
    const fontHeadTags = buildGoogleFontsHeadTags(projectForExport.theme.fontFamily, {
      offlineStrict,
    });
    const allowGoogleFonts = fontHeadTags.length > 0;

    const findIconPath = (fileName: string) =>
      iconEntries.find((i) => i.path.endsWith(`/${fileName}`))?.path;

    const favicon16Path = findIconPath('favicon-16x16.png');
    const favicon32Path = findIconPath('favicon-32x32.png');
    const favicon48Path = findIconPath('favicon-48x48.png');
    const appleTouchPath = findIconPath('apple-touch-icon.png');
    const splashPath = findIconPath('splash-screen.png');
    const icon192Path = findIconPath('icon-192.png');

    const offlineHtml = config.includeOfflinePage
      ? buildPwaOfflineHtml({
          title: manifest.name,
          themeColor: manifest.theme_color,
          backgroundColor: manifest.background_color,
          lang: projectForExport.gameLanguage,
          iconRelPath: icon192Path,
        })
      : null;

    const scopeSlug = buildSafePwaScopeSlug(projectForExport);
    const shellFiles = [
      'index.html',
      'styles.css',
      'runtime.js',
      'pwa-client.js',
      'manifest.webmanifest',
      ...(offlineHtml ? ['offline.html'] : []),
      ...iconEntries.map((i) => i.path),
    ];

    const swCode = buildPwaServiceWorkerScript({
      scopeSlug,
      cacheVersion: config.cacheVersion,
      shellFiles,
      imageFiles,
      audioFiles,
      fontFiles,
      hasOfflinePage: Boolean(offlineHtml),
      allowGoogleFonts,
      maxCacheMb: config.maxCacheMb,
    });

    const pwaClientCode = buildPwaClientScript({
      themeColor: manifest.theme_color,
      backgroundColor: manifest.background_color,
      lang: projectForExport.gameLanguage,
      enableInstallPrompt: config.enableInstallPrompt,
    });

    const cssText = buildExportStylesheetCss();
    const runtimeJs = buildExportRuntimeScript();

    throwIfExportAborted(signal);
    const html = buildStandaloneGameHtml(
      projectForExport,
      assetsMap,
      engineLogoSrc,
      processedUrlsMap,
      {
        mode: 'pwa-package',
        offlineStrict,
        externalCssHref: './styles.css',
        externalScriptSrc: './runtime.js',
        pwa: {
          manifestHref: './manifest.webmanifest',
          themeColor: manifest.theme_color,
          backgroundColor: manifest.background_color,
          appleTitle: manifest.short_name || manifest.name,
          favicon16Href: favicon16Path ? `./${favicon16Path}` : undefined,
          favicon32Href: favicon32Path ? `./${favicon32Path}` : undefined,
          favicon48Href: favicon48Path ? `./${favicon48Path}` : undefined,
          appleTouchIconHref: appleTouchPath ? `./${appleTouchPath}` : undefined,
          splashImageHref: splashPath ? `./${splashPath}` : undefined,
          pwaClientScriptSrc: './pwa-client.js',
        },
      },
    );

    const readmeTxt = buildPwaReadmeTxt({
      title: manifest.name,
      folderName: rootFolderName,
      cacheVersion: config.cacheVersion,
      displayMode: manifest.display,
      hasAudio: audioFiles.length > 0,
      hasImages: imageFiles.length > 0,
      hasFonts: fontFiles.length > 0,
      hasOfflinePage: Boolean(offlineHtml),
      iconPaths: iconEntries.map((i) => i.path),
      lang: projectForExport.gameLanguage,
    });
    const headersTxt = buildPwaHostingHeaders({allowGoogleFonts});

    rootFolder.file('styles.css', cssText, {compression: 'DEFLATE'});
    rootFolder.file('runtime.js', runtimeJs, {compression: 'DEFLATE'});
    rootFolder.file('pwa-client.js', pwaClientCode, {compression: 'DEFLATE'});
    rootFolder.file('manifest.webmanifest', manifestJson, {compression: 'DEFLATE'});
    rootFolder.file('_headers', headersTxt, {compression: 'DEFLATE'});
    rootFolder.file('sw.js', swCode, {compression: 'DEFLATE'});
    if (offlineHtml) {
      rootFolder.file('offline.html', offlineHtml, {compression: 'DEFLATE'});
    }
    rootFolder.file('index.html', html, {compression: 'DEFLATE'});
    rootFolder.file('README.txt', readmeTxt, {compression: 'DEFLATE'});

    removeEmptyZipDirs(zip, `${rootFolderName}/`);

    const allPackagedPaths = Object.keys(zip.files)
      .filter((k) => k.startsWith(`${rootFolderName}/`) && !zip.files[k].dir)
      .map((k) => k.slice(rootFolderName.length + 1))
      .sort();

    verifyExportPackageIntegrity({
      mode: 'pwa-package',
      html,
      runtimeJs,
      stylesCss: cssText,
      assetsMap,
      processedUrlsMap,
      engineLogoSrc,
      zip,
      zipRootPrefix: rootFolderName,
      missingAssetIds,
      strictMissingAssets: options?.strictMissingAssets,
      skipFullPayloadReparse: true,
    });

    const validation = validatePwaPackage({
      project: projectForExport,
      config,
      manifest,
      icons: iconEntries,
      serviceWorkerCode: swCode,
      offlineHtml,
      pwaClientCode,
      runtimeJs,
      missingAssetIds,
      rawMediaBytes,
      allPackagedPaths,
    });

    return {
      zip,
      rootFolderName,
      manifest,
      validation,
      report,
      missingAssetIds,
      icons: iconEntries,
      files: allPackagedPaths,
    };
  } finally {
    recordMap.clear();
    zipPathByHash.clear();
    usedZipAssetPaths.clear();
  }
}

export async function exportPwaGamePackage(
  project: TaleboundProject,
  config?: PwaExportConfig,
  options?: BuildPwaGamePackageOptions,
): Promise<PwaExportPackageResult> {
  const result = await buildPwaGamePackage(project, config, options);
  throwIfExportAborted(options?.signal);
  const zipBlob = await result.zip.generateAsync({type: 'blob', streamFiles: true});
  throwIfExportAborted(options?.signal);
  triggerBlobDownload(zipBlob, `${result.rootFolderName}-pwa.zip`);
  return {
    report: result.report,
    missingAssetIds: result.missingAssetIds,
    rootFolderName: result.rootFolderName,
    validation: result.validation,
  };
}

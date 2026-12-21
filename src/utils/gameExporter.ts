import JSZip from 'jszip';
import {getAllAssetMetas, getAsset} from '../db/indexedDb';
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
import {buildExportStylesheetCss, buildGoogleFontsHeadTags} from './export/exportStyles';
import type {
  BuildStandaloneHtmlOptions,
  EmbeddedAssetEntry,
  ExportPackageOptions,
  ExportPackageResult,
  ExportSizeEstimate,
} from './export/exportTypes';
import {buildStandaloneGameHtml} from './export/htmlBuilder';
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
  const zip = mode === 'zip-package' ? new JSZip() : null;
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

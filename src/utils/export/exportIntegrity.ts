import type JSZip from 'jszip';
import {isSafeRuntimeMediaUrl} from '../exportSecurity';
import {isSafeArchiveEntryPath} from '../zipSecurity';
import type {EmbeddedAssetEntry} from './exportTypes';

export interface VerifyExportPackageParams {
  mode: 'single-html' | 'zip-package' | 'pwa-package';
  html: string;
  runtimeJs?: string;
  stylesCss?: string;
  assetsMap: Record<string, EmbeddedAssetEntry>;
  processedUrlsMap: Record<string, string>;
  engineLogoSrc: string;
  zip?: JSZip | null;
  zipRootPrefix?: string;
  missingAssetIds: string[];
  strictMissingAssets?: boolean;
  skipFullPayloadReparse?: boolean;
}

export function verifyExportPackageIntegrity(params: VerifyExportPackageParams): void {
  const {
    mode,
    html,
    runtimeJs,
    stylesCss,
    assetsMap,
    processedUrlsMap,
    engineLogoSrc,
    zip,
    zipRootPrefix,
    missingAssetIds,
    strictMissingAssets,
    skipFullPayloadReparse,
  } = params;

  if (strictMissingAssets && missingAssetIds.length > 0) {
    throw new Error(
      `Dışa aktarma bütünlük kontrolü başarısız: ${missingAssetIds.length} eksik medya kaydı var (${missingAssetIds.slice(0, 3).join(', ')}).`,
    );
  }

  if (!html || html.length < 200) {
    throw new Error('Oluşturulan HTML çıktı boş veya bozuk.');
  }

  const cspMetaMatch = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(
    html,
  );
  const cspHeaderValue = cspMetaMatch?.[1] ?? '';
  const hasValidWorkerCsp =
    mode === 'pwa-package'
      ? cspHeaderValue.includes("worker-src 'self'") && cspHeaderValue.includes("manifest-src 'self'")
      : cspHeaderValue.includes("worker-src 'none'");

  if (
    !cspMetaMatch ||
    !cspHeaderValue ||
    cspHeaderValue.includes("'unsafe-eval'") ||
    cspHeaderValue.includes("'unsafe-inline'") ||
    !cspHeaderValue.includes("default-src 'none'") ||
    !hasValidWorkerCsp ||
    !cspHeaderValue.includes("frame-src 'none'") ||
    !cspHeaderValue.includes("object-src 'none'") ||
    !cspHeaderValue.includes("base-uri 'none'")
  ) {
    throw new Error('Dışa aktarılan HTML güvenlik ilkesi (CSP) doğrulanamadı.');
  }

  const dataMatch = /<script id="talebound-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  );
  if (!dataMatch) {
    throw new Error('Oyun veri bloğu (talebound-data) oluşturulan pakette bulunamadı.');
  }
  if (!skipFullPayloadReparse) {
    const parsed = JSON.parse(dataMatch[1]) as {
      scenes?: unknown[];
      assets?: Record<string, EmbeddedAssetEntry>;
    };
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
      throw new Error('Dışa aktarılan oyun verisinde geçerli sahne listesi bulunamadı.');
    }
  } else if (!dataMatch[1].includes('"scenes":[{')) {
    throw new Error('Dışa aktarılan oyun verisinde geçerli sahne listesi bulunamadı.');
  }

  const usesExternalRuntime = mode === 'zip-package' || mode === 'pwa-package';
  const scriptContentToCheck = usesExternalRuntime ? runtimeJs || '' : html;
  if (
    !scriptContentToCheck.includes('TB_ALLOWED_FONTS') ||
    !scriptContentToCheck.includes('tbProcessDitherPixels') ||
    !scriptContentToCheck.includes('function render()')
  ) {
    throw new Error('Oyun çalışma zamanı motor betiği veya dither çekirdeği eksik.');
  }

  for (const [assetId, entry] of Object.entries(assetsMap)) {
    if (!isSafeRuntimeMediaUrl(entry.url)) {
      throw new Error(`Güvensiz medya URL’si tespit edildi (${assetId}).`);
    }
  }
  for (const [key, url] of Object.entries(processedUrlsMap)) {
    if (!isSafeRuntimeMediaUrl(url, 'image')) {
      throw new Error(`Güvensiz efekt medya URL’si tespit edildi (${key}).`);
    }
  }
  if (engineLogoSrc && !isSafeRuntimeMediaUrl(engineLogoSrc, 'image')) {
    throw new Error('Motor logosu için güvensiz URL tespit edildi.');
  }

  if (usesExternalRuntime) {
    if (!zip) {
      throw new Error('ZIP arşivi oluşturulamadı.');
    }
    if (!stylesCss || !runtimeJs) {
      throw new Error('ZIP paketi için harici CSS veya JS dosyaları eksik.');
    }
    const cleanPrefix =
      mode === 'pwa-package' && zipRootPrefix ? `${zipRootPrefix.replace(/\/+$/, '')}/` : '';
    const requiredRootFiles =
      mode === 'pwa-package'
        ? [
            'index.html',
            'styles.css',
            'runtime.js',
            'pwa-client.js',
            'manifest.webmanifest',
            'sw.js',
            'README.txt',
          ]
        : ['index.html', 'styles.css', 'runtime.js'];

    for (const fileName of requiredRootFiles) {
      if (!zip.file(`${cleanPrefix}${fileName}`)) {
        throw new Error(
          `ZIP paketi zorunlu kök dosyalarından biri eksik: ${cleanPrefix}${fileName}`,
        );
      }
    }

    const expectedPaths: string[] = [];
    for (const entry of Object.values(assetsMap)) {
      expectedPaths.push(entry.url);
    }
    for (const url of Object.values(processedUrlsMap)) {
      expectedPaths.push(url);
    }
    if (engineLogoSrc) {
      expectedPaths.push(engineLogoSrc);
    }

    const uniquePaths = new Set<string>();
    for (const relPath of expectedPaths) {
      if (!relPath.startsWith('assets/') || !isSafeArchiveEntryPath(relPath, false)) {
        throw new Error(`ZIP içindeki medya yolu beklenen biçimde değil: ${relPath}`);
      }
      if (uniquePaths.has(relPath)) {
        continue;
      }
      uniquePaths.add(relPath);
      if (!zip.file(`${cleanPrefix}${relPath}`)) {
        throw new Error(`ZIP paketinde beklenen medya dosyası eksik: ${cleanPrefix}${relPath}`);
      }
    }
  }
}

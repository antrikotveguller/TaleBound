import type {ExportValidationReport} from '../projectValidation';

export interface EmbeddedAssetEntry {
  url: string;
  pixelArt: boolean;
}

export interface BuildStandaloneHtmlOptions {
  mode?: 'single-html' | 'zip-package';
  offlineStrict?: boolean;
  externalCssHref?: string;
  externalScriptSrc?: string;
}

export interface ExportPackageOptions {
  offlineStrict?: boolean;
  strictMissingAssets?: boolean;
  signal?: AbortSignal;
}

export interface ExportSizeEstimate {
  uniqueAssetCount: number;
  rawMediaBytes: number;
  estimatedSingleHtmlBytes: number;
  estimatedZipBytes: number;
}

export interface ExportPackageResult {
  report: ExportValidationReport;
  missingAssetIds: string[];
}

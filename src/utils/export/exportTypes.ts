import type {ExportValidationReport} from '../projectValidation';

export interface EmbeddedAssetEntry {
  url: string;
  pixelArt: boolean;
}

export interface BuildStandaloneHtmlPwaMeta {
  manifestHref: string;
  themeColor: string;
  backgroundColor: string;
  appleTitle: string;
  appleTouchIconHref?: string;
  splashImageHref?: string;
  favicon16Href?: string;
  favicon32Href?: string;
  favicon48Href?: string;
  pwaClientScriptSrc: string;
}

export interface BuildStandaloneHtmlOptions {
  mode?: 'single-html' | 'zip-package' | 'pwa-package';
  offlineStrict?: boolean;
  externalCssHref?: string;
  externalScriptSrc?: string;
  pwa?: BuildStandaloneHtmlPwaMeta;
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

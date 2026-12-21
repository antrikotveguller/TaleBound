const DEFAULT_DOWNLOAD_REVOKE_DELAY_MS = 5000;

/**
 * Triggers a browser file download for a Blob and schedules Object URL revocation
 * after a mobile-safe grace window so large archives finish streaming before cleanup.
 */
export function triggerBlobDownload(
  blob: Blob,
  fileName: string,
  revokeDelayMs = DEFAULT_DOWNLOAD_REVOKE_DELAY_MS,
): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), Math.max(0, revokeDelayMs));
  }
}

import {RUNTIME_BOOTSTRAP_JS} from './export/runtime/runtimeBootstrap';
import {RUNTIME_MEDIA_AND_ROUTING_JS} from './export/runtime/runtimeMediaAndRouting';
import {RUNTIME_RENDERER_JS} from './export/runtime/runtimeRenderer';

let cachedRuntimeScript: string | null = null;

/**
 * Self-contained ES5 runtime script embedded in standalone HTML and ZIP exports.
 * Cached after first assembly so repeated exports skip string concatenation.
 */
export function buildExportRuntimeScript(): string {
  if (cachedRuntimeScript !== null) {
    return cachedRuntimeScript;
  }
  cachedRuntimeScript = [
    RUNTIME_BOOTSTRAP_JS,
    RUNTIME_MEDIA_AND_ROUTING_JS,
    RUNTIME_RENDERER_JS,
  ].join('\n');
  return cachedRuntimeScript;
}

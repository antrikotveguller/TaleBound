import crypto from 'crypto';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const STUDIO_PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function normalizeBasePath(raw?: string, fallback = '/'): string {
  const trimmed = (raw ?? fallback).trim();
  if (!trimmed || trimmed === '/') return '/';
  if (trimmed === '.' || trimmed === './') return './';
  const cleaned = trimmed.replace(/^\.?\/*/, '');
  if (!cleaned) return '/';
  return `/${cleaned.replace(/\/*$/, '')}/`;
}

function collectDistFiles(dir: string, rootDir: string, out: string[]): void {
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectDistFiles(full, rootDir, out);
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, full).replace(/\\/g, '/');
      if (
        rel === 'sw.js' ||
        rel === '_headers' ||
        rel === '_redirects' ||
        rel === '.nojekyll' ||
        rel.endsWith('.map')
      ) {
        continue;
      }
      out.push(rel);
    }
  }
}

function extractIndexHtmlBootFiles(indexHtmlPath: string, basePath: string): Set<string> {
  const result = new Set<string>();
  if (!fs.existsSync(indexHtmlPath)) return result;
  const html = fs.readFileSync(indexHtmlPath, 'utf8');
  const attrRe = /(?:src|href)="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(html)) !== null) {
    const raw = match[1];
    if (!raw || raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
      continue;
    }
    let rel = '';
    if (raw.startsWith(basePath)) {
      rel = raw.slice(basePath.length);
    } else if (basePath === './' && raw.startsWith('/')) {
      rel = raw.slice(1);
    } else {
      continue;
    }
    rel = rel.split(/[?#]/)[0].replace(/^\/+/, '');
    if (rel && /\.(?:js|mjs|css)$/i.test(rel)) {
      result.add(rel);
    }
  }
  return result;
}

export default defineConfig(({command, mode}) => {
  // Ensure plain `npm run build` always emits production React bundles even if the shell has NODE_ENV=development
  if (command === 'build' && mode === 'production' && process.env.NODE_ENV !== 'production') {
    process.env.NODE_ENV = 'production';
  }
  // Default production builds to '/TaleBound/' for GitHub Pages subdirectory origin isolation;
  // dev server stays at '/' for local/AI Studio preview, and VITE_BASE_PATH overrides either.
  const defaultBase = command === 'build' ? '/TaleBound/' : '/';
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH, defaultBase);

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            const unbundledEntries = fs
              .readdirSync(srcAssets)
              .filter((name) => name !== 'talebound-intro-logo.png');
            if (unbundledEntries.length > 0) {
              fs.cpSync(srcAssets, distAssets, {
                recursive: true,
                force: true,
                filter: (src) => path.basename(src) !== 'talebound-intro-logo.png',
              });
            }
          }
        },
      },
      {
        name: 'talebound-pwa-and-csp',
        apply: 'build',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            if (html.includes('http-equiv="Content-Security-Policy"')) {
              return html;
            }
            return html.replace(
              '<meta name="viewport"',
              `<meta http-equiv="Content-Security-Policy" content="${STUDIO_PRODUCTION_CSP}" />\n    <meta name="viewport"`,
            );
          },
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const swPath = path.join(distDir, 'sw.js');
          if (!fs.existsSync(swPath)) {
            return;
          }
          const files: string[] = [];
          collectDistFiles(distDir, distDir, files);
          files.sort();

          const CRITICAL_FILES = new Set([
            'index.html',
            'theme-init.js',
            'boot-guard.js',
          ]);
          const indexBootAssets = extractIndexHtmlBootFiles(path.join(distDir, 'index.html'), basePath);
          const criticalFiles: string[] = [];
          const optionalFiles: string[] = [];

          for (const rel of files) {
            if (CRITICAL_FILES.has(rel) || indexBootAssets.has(rel)) {
              criticalFiles.push(rel);
            } else {
              optionalFiles.push(rel);
            }
          }

          // Fallback safety: if index.html parsing unexpectedly yielded no JS/CSS, treat all JS/CSS as critical
          if (!criticalFiles.some((f) => /\.(?:js|mjs)$/i.test(f))) {
            const fallbackCritical: string[] = [];
            const fallbackOptional: string[] = [];
            for (const rel of files) {
              if (CRITICAL_FILES.has(rel) || /\.(?:js|mjs|css)$/i.test(rel)) {
                fallbackCritical.push(rel);
              } else {
                fallbackOptional.push(rel);
              }
            }
            criticalFiles.length = 0;
            optionalFiles.length = 0;
            criticalFiles.push(...fallbackCritical);
            optionalFiles.push(...fallbackOptional);
          }

          const criticalPrecacheList = Array.from(
            new Set([basePath, ...criticalFiles.map((rel) => `${basePath}${rel}`)]),
          );
          const optionalPrecacheList = Array.from(
            new Set(optionalFiles.map((rel) => `${basePath}${rel}`)),
          );

          const hash = crypto.createHash('sha256');
          for (const rel of files) {
            const full = path.join(distDir, rel);
            const buf = fs.readFileSync(full);
            hash.update(`${basePath}${rel}`);
            hash.update(buf);
          }
          const cacheVersion = `talebound-v1-${hash.digest('hex').slice(0, 12)}`;
          const rawSw = fs.readFileSync(swPath, 'utf8');

          const versionToken = "'__TALEBOUND_CACHE_VERSION__'";
          const criticalToken = "['__TALEBOUND_CRITICAL_PRECACHE_URLS__']";
          const optionalToken = "['__TALEBOUND_OPTIONAL_PRECACHE_URLS__']";

          if (
            !rawSw.includes(versionToken) ||
            !rawSw.includes(criticalToken) ||
            !rawSw.includes(optionalToken)
          ) {
            throw new Error(
              '[talebound-pwa-and-csp] Expected SW precache placeholders were not found in dist/sw.js.',
            );
          }

          const nextSw = rawSw
            .replace(versionToken, () => JSON.stringify(cacheVersion))
            .replace(criticalToken, () => JSON.stringify(criticalPrecacheList))
            .replace(optionalToken, () => JSON.stringify(optionalPrecacheList));
          fs.writeFileSync(swPath, nextSw, 'utf8');
          fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
              {
                name: 'vendor-motion',
                test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/,
              },
              {
                name: 'vendor-jszip',
                test: /node_modules[\\/]jszip[\\/]/,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
              },
              {
                name: 'i18n-locales',
                test: /[\\/]src[\\/]i18n[\\/](tr|az|en|es|fr|ru|ja)\.ts$/,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

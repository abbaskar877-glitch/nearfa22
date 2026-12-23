import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

function extractPackToDist(
  packPath: string,
  distDir: string,
  stripBr = false,
  stripPrefix = '',
  keyFilter?: (relPath: string) => boolean,
): void {
  if (!fs.existsSync(packPath)) return;
  const fd = fs.openSync(packPath, 'r');
  try {
    const head = Buffer.alloc(8);
    if (fs.readSync(fd, head, 0, 8, 0) !== 8) return;
    if (head.subarray(0, 4).toString('ascii') !== 'NFPK') return;
    const hLen = head.readUInt32LE(4);
    const hBuf = Buffer.alloc(hLen);
    if (fs.readSync(fd, hBuf, 0, hLen, 8) !== hLen) return;
    const parsed = JSON.parse(hBuf.toString('utf8')) as { entries?: Record<string, [number, number]> };
    if (!parsed.entries) return;
    const pStart = 8 + hLen;
    for (const [rawKey, [off, len]] of Object.entries(parsed.entries)) {
      let rel = rawKey.replace(/\\/g, '/').replace(/^\/+/, '');
      if (stripPrefix && rel.startsWith(stripPrefix)) rel = rel.slice(stripPrefix.length);
      if (stripBr && rel.endsWith('.br')) rel = rel.slice(0, -3);
      if (keyFilter && !keyFilter(rel)) continue;
      const outFile = path.resolve(distDir, rel);
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      const buf = Buffer.alloc(len);
      if (len > 0) fs.readSync(fd, buf, 0, len, pStart + off);
      fs.writeFileSync(outFile, stripBr && rawKey.endsWith('.br') ? zlib.brotliDecompressSync(buf) : buf);
    }
  } finally {
    fs.closeSync(fd);
  }
}

export default defineConfig(() => {
  const envBase = process.env.VITE_BASE_PATH?.trim();
  const rawBase = envBase && envBase.length > 0 ? envBase : '/nearfa22/';
  const withLeading = rawBase.startsWith('/') ? rawBase : `/${rawBase}`;
  const basePath = withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
  const escapedBase = basePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return {
    base: '/nearfa22/',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: basePath,
          name: 'nearfa — رحلتك في تعلّم اللغات',
          short_name: 'نيرفا',
          description: 'تابع مسارك، اقرأ القصص، وتعلّم كلمات جديدة.',
          dir: 'rtl',
          lang: 'ar',
          theme_color: '#FAF6EE',
          background_color: '#FAF6EE',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: basePath,
          scope: basePath,
          icons: [
            {
              src: `${basePath}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Only precache the lightweight app shell & icons (< 1.5 MB total) so mobile install stays super fast
          globPatterns: [
            'index.html',
            'manifest.webmanifest',
            'favicon.ico',
            'icon.svg',
            'pwa-*.png',
            'app-logo.webp',
            'apple-touch-icon.png',
            'assets/index-*.{js,css}',
          ],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [
            new RegExp(`^${escapedBase}(?:api|models|draco|images|src/assets|assets/(?:aistudio|greetings|splash))/`),
            /^\/api\//,
            /\.[a-z0-9]{1,8}(?:\?.*)?$/i,
          ],
          runtimeCaching: [
            {
              urlPattern: new RegExp(`^https?://[^/]+${escapedBase}.*\\.(?:png|jpe?g|webp|svg|ico)(?:\\?.*)?$`, 'i'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'app-images-cache',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 60,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: new RegExp(`^https?://[^/]+${escapedBase}assets/.*\\.(?:js|css)(?:\\?.*)?$`, 'i'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'app-chunks-cache-v2',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {statuses: [200]},
              },
            },
            {
              urlPattern: new RegExp(`^https?://[^/]+${escapedBase}ui-i18n/.*\\.json(?:\\?.*)?$`, 'i'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'ui-i18n-packs-cache',
                expiration: {
                  maxEntries: 25,
                  maxAgeSeconds: 60 * 60 * 24 * 60,
                },
                cacheableResponse: {statuses: [200]},
              },
            },
            {
              urlPattern: ({url}) =>
                url.origin === self.location.origin &&
                (url.pathname.startsWith('/api/stories') ||
                  url.pathname.startsWith('/api/story/') ||
                  url.pathname.startsWith('/api/illustrated-stories') ||
                  url.pathname.startsWith('/api/events')),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-content-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                cacheableResponse: {statuses: [200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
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
          const dataDir = path.resolve(import.meta.dirname, 'data');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Extract packed static assets into dist/ so static hosts (e.g. GitHub Pages) serve everything cleanly
          if (fs.existsSync(distDir)) {
            extractPackToDist(path.join(dataDir, 'public-images.pack'), distDir, false);
            extractPackToDist(path.join(dataDir, 'public-assets.pack'), distDir, false);
            extractPackToDist(path.join(dataDir, 'ui-i18n.pack'), path.join(distDir, 'ui-i18n'), true, 'ui-i18n/');
            extractPackToDist(path.join(dataDir, 'public-static.pack'), distDir, true);
            extractPackToDist(path.join(dataDir, 'curriculum-packs.pack'), distDir, true);
            for (let i = 0; i <= 8; i++) {
              extractPackToDist(
                path.join(dataDir, `models.pack.${i}`),
                distDir,
                true,
                '',
                (rel) => !rel.startsWith('models/spec-'),
              );
            }
            const dracoSrc = path.resolve(
              import.meta.dirname,
              'node_modules/three/examples/jsm/libs/draco/gltf',
            );
            if (fs.existsSync(dracoSrc)) {
              fs.cpSync(dracoSrc, path.resolve(distDir, 'draco'), {
                recursive: true,
                force: true,
              });
            }
          }
          // Ensure GitHub Pages SPA fallback & raw static asset serving without Jekyll filtering
          const indexHtml = path.resolve(distDir, 'index.html');
          if (fs.existsSync(indexHtml)) {
            fs.copyFileSync(indexHtml, path.resolve(distDir, '404.html'));
            fs.writeFileSync(path.resolve(distDir, '.nojekyll'), '');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
      dedupe: ['react', 'react-dom', 'react-router-dom'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-router-dom',
        '@tanstack/react-query',
      ],
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR or CONTROL_PLANE_PORT env var.
      // Do not modify—file watching is disabled to prevent flickering and startup lag.
      hmr:
        process.env.DISABLE_HMR === 'true' || Boolean(process.env.CONTROL_PLANE_PORT)
          ? false
          : true,
      watch:
        process.env.DISABLE_HMR === 'true' || Boolean(process.env.CONTROL_PLANE_PORT)
          ? null
          : {},
    },
    build: {
      chunkSizeWarningLimit: 3500,
    },
  };
});


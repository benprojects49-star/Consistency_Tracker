import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const STATIC_PWA_FILES = [
  '.nojekyll',
  'manifest.json',
  'sw.js',
  'icon.svg',
  'apple-touch-icon.png',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
];

const DEV_SW_CLEANUP_SCRIPT = `
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if ('navigate' in client) {
        client.navigate(client.url);
      }
    }
  })());
});
`;

export default defineConfig(() => {
  let resolvedOutDir = 'dist';
  return {
    base: './',
    publicDir: false,
    plugins: [
      {
        name: 'cleanup-stale-dev-sw',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath === '/dev-sw.js' || urlPath.startsWith('/workbox-')) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
              res.end(DEV_SW_CLEANUP_SCRIPT);
              return;
            }
            if (urlPath === '/registerSW.js') {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store, max-age=0');
              res.end('');
              return;
            }
            next();
          });
        },
      },
      {
        name: 'copy-static-pwa-files',
        apply: 'build',
        configResolved(config) {
          resolvedOutDir = config.build.outDir || 'dist';
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const rootDir = import.meta.dirname;
          const distDir = path.resolve(rootDir, resolvedOutDir);
          if (!fs.existsSync(distDir)) return;

          for (const fileName of STATIC_PWA_FILES) {
            const srcFile = path.resolve(rootDir, fileName);
            const destFile = path.resolve(distDir, fileName);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, destFile);
            }
          }

          const distHtmlPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distHtmlPath)) {
            let html = fs.readFileSync(distHtmlPath, 'utf-8');
            html = html
              .replace(/\.\/assets\/manifest-[^"]+\.json/g, './manifest.json')
              .replace(/\.\/assets\/apple-touch-icon-[^"]+\.png/g, './apple-touch-icon.png')
              .replace(/\.\/assets\/icon-[^"]+\.svg/g, './icon.svg');
            fs.writeFileSync(distHtmlPath, html, 'utf-8');
          }
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 800,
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

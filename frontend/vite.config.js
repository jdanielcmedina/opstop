import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import fs from 'fs'

function opstopVersionPlugin(version) {
  return {
    name: 'opstop-version-json',
    buildStart() {
      const payload = {
        version,
        // Default soft update — set VITE_FORCE_UPDATE=1 only when a hard refresh is required
        force: process.env.VITE_FORCE_UPDATE === '1',
        message: 'Nova versão da OPSTOP disponível.',
        builtAt: new Date().toISOString(),
      }
      const outDir = path.resolve(__dirname, 'public')
      fs.mkdirSync(outDir, { recursive: true })
      fs.writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(payload, null, 2))
    },
  }
}

const appVersion = process.env.VITE_APP_VERSION || `opstop-${Date.now()}`

export default defineConfig({
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
  },
  plugins: [
    react(),
    opstopVersionPlugin(appVersion),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
        'icon-192x192.png',
        'icon-512x512.png',
        'icon-192x192-maskable.png',
        'icon-512x512-maskable.png',
        'version.json',
      ],
      manifest: {
        name: 'OPSTOP - Alertas de Trânsito',
        short_name: 'OPSTOP',
        description: 'Alertas de Trânsito em Tempo Real',
        theme_color: '#E02020',
        background_color: '#121212',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        // Prefer opening same-origin links (magic-link) in the installed PWA when supported
        handle_links: 'preferred',
        launch_handler: { client_mode: ['navigate-existing', 'auto'] },
        icons: [
          { src: '/icon-72x72.png', sizes: '72x72', type: 'image/png', purpose: 'any' },
          { src: '/icon-96x96.png', sizes: '96x96', type: 'image/png', purpose: 'any' },
          { src: '/icon-128x128.png', sizes: '128x128', type: 'image/png', purpose: 'any' },
          { src: '/icon-144x144.png', sizes: '144x144', type: 'image/png', purpose: 'any' },
          { src: '/icon-152x152.png', sizes: '152x152', type: 'image/png', purpose: 'any' },
          { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-192x192-maskable.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icon-384x384.png', sizes: '384x384', type: 'image/png', purpose: 'any' },
          { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-512x512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
        // Never precache version.json — must always hit network for force updates
        globIgnores: ['**/version.json'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname === '/version.json',
            handler: 'NetworkOnly',
            options: {
              cacheName: 'opstop-version'
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'opstop-api-cache',
              networkTimeoutSeconds: 8,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 5 * 60
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true
  }
})

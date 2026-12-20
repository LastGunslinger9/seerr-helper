import { defineConfig } from 'vite'
import { resolve } from 'path'
import { crx, defineManifest } from '@crxjs/vite-plugin'

const manifest = defineManifest({
  manifest_version: 3,
  name: 'seerr-helper',
  version: '2.0.0',
  description: 'Request Letterboxd films and shows in Seerr, in HD or 4K.',
  permissions: ['storage'],
  // Seerr can live at any address; the settings page asks Chrome for the one you enter.
  host_permissions: ['http://*/*', 'https://*/*'],
  content_scripts: [
    {
      matches: ['https://letterboxd.com/film/*'],
      js: ['content/index.ts'],
      run_at: 'document_idle',
    },
  ],
  background: {
    service_worker: 'background/worker.ts',
    type: 'module',
  },
  options_ui: {
    page: 'options/index.html',
    open_in_tab: true,
  },
  icons: {
    16: 'icons/icon16.png',
    48: 'icons/icon48.png',
    128: 'icons/icon128.png',
  },
  action: {
    default_title: 'seerr-helper settings',
    default_icon: {
      16: 'icons/icon16.png',
      48: 'icons/icon48.png',
    },
  },
})

export default defineConfig({
  root: resolve(__dirname, 'src'),
  publicDir: resolve(__dirname, 'public'),
  plugins: [crx({ manifest })],
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
})

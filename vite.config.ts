import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ command, isPreview }) => ({
  // Endereço no GitHub Pages. No desenvolvimento, o jogo fica na raiz.
  base: command === 'build' || isPreview ? '/o-presente-encantado/' : '/',
  build: { chunkSizeWarningLimit: 2000 }, // o Phaser sozinho passa do aviso padrão
  plugins: [
    VitePWA({
      registerType: 'prompt', // quem decide a hora de atualizar é src/systems/pwa.ts
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      manifest: {
        name: 'O Presente Encantado',
        short_name: 'Presente Encantado',
        description: 'Um jogo de história e magia na Escola Ipê-Dourado.',
        lang: 'pt-BR',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#2b1d52',
        theme_color: '#2b1d52',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}));

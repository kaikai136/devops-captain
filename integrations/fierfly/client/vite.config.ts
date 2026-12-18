import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  plugins: [react(), tailwindcss()], base: '/fierfly/',
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  // Scan the integrated entry, not the unused icon comparison / playground pages.
  optimizeDeps: {
    entries: ['src/main.tsx'],
    include: [
      'react', 'react-dom/client', 'react/jsx-runtime',
      '@fluentui/react-icons/svg/arrow-clockwise-dashes-settings',
      '@fluentui/react-icons/svg/bot-sparkle',
      '@fluentui/react-icons/svg/chart-multiple',
      '@fluentui/react-icons/svg/design-ideas',
    ],
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Do not pull shared React dependencies into the optional chart bundle.
        manualChunks(id) {
          const modulePath = id.replace(/\\/g, '/');
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(modulePath)) return 'vendor-react';
          // Both the shell and charts use clsx; keep this tiny helper independent.
          if (modulePath.includes('/node_modules/clsx/')) return 'vendor-ui';
          if (modulePath.includes('/node_modules/@xterm/')) return 'vendor-xterm';
          if (modulePath.includes('/node_modules/recharts/')) return 'vendor-charts';
        },
      },
    },
  },
  server: { host: '127.0.0.1', port: 3000, proxy: {
    '/api': process.env.CAPTAIN_API_TARGET || 'http://127.0.0.1:8001',
    '/ws': { target: process.env.CAPTAIN_API_TARGET || 'http://127.0.0.1:8001', ws: true },
  } },
});

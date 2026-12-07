import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'frontend',
  envDir: '..',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    watch: {
      awaitWriteFinish: {
        stabilityThreshold: 120,
        pollInterval: 30,
      },
    },
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});

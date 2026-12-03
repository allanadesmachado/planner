import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the static build also works from a sub-folder (e.g. GitHub Pages).
  base: './',
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  build: { target: 'es2020', sourcemap: true },
});

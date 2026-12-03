import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL(p, import.meta.url));

// Source lives in src/. The production build is written to the repository root
// (index.html + assets/) so GitHub Pages can serve it from "main / root".
export default defineConfig({
  root: here('./src'),
  publicDir: here('./public'),
  base: './',
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  build: {
    outDir: here('.'),
    emptyOutDir: false,
    target: 'es2020',
    sourcemap: false,
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  root: 'src/standalone',
  base: './',
  publicDir: 'public',
  plugins: [react(), tailwind()],
  build: {
    outDir: '../../dist/standalone',
    emptyOutDir: true,
  },
});

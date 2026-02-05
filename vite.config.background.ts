import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify(
      process.env.NODE_ENV || 'production'
    ),
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/background.ts'),
      formats: ['iife'],
      name: 'FableforceBackground',
      fileName: () => 'background.js',
    },
    outDir: 'dist',
    emptyOutDir: false,
  },
});

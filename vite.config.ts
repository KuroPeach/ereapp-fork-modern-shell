import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    cssTarget: 'chrome39',
    emptyOutDir: true,
    minify: false,
    outDir: '../dist',
    rollupOptions: {
      external: ['/js/pwa-elements/ionicpwaelements/ionicpwaelements.esm.js'],
    },
    target: 'es2015',
  },
  plugins: [
    vue(),
    legacy({
      modernPolyfills: false,
      modernTargets: ['chrome 58'],
      polyfills: false,
      targets: ['chrome 39'],
    }),
  ],
  publicDir: './public',
  resolve: { alias: { '@': resolve(__dirname, './src') } },
  root: './src',
});

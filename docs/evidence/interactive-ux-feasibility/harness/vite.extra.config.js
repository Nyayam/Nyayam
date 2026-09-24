import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
const pages = ['x-motion-mini','x-motion-lazyasync','x-motion-animate','x-gsap-core','x-gsap-st','x-react-hooks'];
export default defineConfig({ plugins: [react()], build: { outDir: 'dist-extra', manifest: true, rollupOptions: { input: Object.fromEntries(pages.map(p => [p, resolve(import.meta.dirname, `${p}.html`)])) } } });

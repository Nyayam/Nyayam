import { defineConfig } from 'vite'; import react from '@vitejs/plugin-react'; import { resolve } from 'node:path';
export default defineConfig({ plugins: [react()], build: { rollupOptions: { input: { aria: resolve(import.meta.dirname, 'aria.html'), radix: resolve(import.meta.dirname, 'radix.html') } } } });

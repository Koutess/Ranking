import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', root: 'src/renderer', plugins: [react()], test: { root: '.' }, build: { outDir: '../../dist', emptyOutDir: true } });

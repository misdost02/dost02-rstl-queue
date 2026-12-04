import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({ test: { exclude: ['e2e/**', 'node_modules/**', '.next/**'] }, resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } } });

import { defineConfig } from 'vite';
// Relativa sökvägar så att samma bygge fungerar både på webben och i exe-filen.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });

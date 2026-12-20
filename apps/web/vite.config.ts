import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Trial mode (knowledge/decisions/e2e-trial-mode.md) is a build-time switch; without it the
  // PGlite-backed API is replaced by a stub so the database engine is not bundled.
  const trial = (process.env.VITE_LOCAL_DB ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_LOCAL_DB) === '1';
  const ios = (process.env.VITE_IOS ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_IOS) === '1';
  if (trial && ios) throw new Error('VITE_IOS and VITE_LOCAL_DB cannot both be set');
  if (ios && !existsSync(new URL('.env.ios.local', import.meta.url))) {
    throw new Error('apps/web/.env.ios.local is missing (production VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)');
  }
  return {
    plugins: [react()],
    // PGlite ships its own WASM; pre-bundling breaks it.
    optimizeDeps: { exclude: ['@electric-sql/pglite'] },
    resolve: {
      alias: [
        ...(trial ? [] : [{ find: /^(.*)\/local\/localApi$/, replacement: fileURLToPath(new URL('src/shared/api/local/disabled.ts', import.meta.url)) }]),
        ...(ios ? [] : [{ find: /^(.*)\/ios\/iosBridge$/, replacement: fileURLToPath(new URL('src/shared/ios/disabled.ts', import.meta.url)) }]),
      ],
    },
    test: { environment: 'jsdom', setupFiles: ['src/test/setup.ts'], include: ['src/**/*.test.tsx', 'src/**/*.test.ts'] },
  };
});

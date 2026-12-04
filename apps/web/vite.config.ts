import { defineConfig } from 'vite';
import type { ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';

function service(prefix: string, target: string): Record<string, ProxyOptions> {
  return {
    [prefix]: {
      target,
      changeOrigin: true,
      rewrite: (path) => path.slice(prefix.length) || '/',
    },
  };
}

const proxy = {
  ...service('/api/catalog', process.env.CATALOG_URL ?? 'http://localhost:4001'),
  ...service('/api/accounts', process.env.ACCOUNTS_URL ?? 'http://localhost:4002'),
  ...service('/api/playback', process.env.PLAYBACK_URL ?? 'http://localhost:4003'),
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 8080, strictPort: true, proxy },
});

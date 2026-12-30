import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Send API requests to the conversion service, so the browser stays on one origin.
  const proxy = {
    '/Merge': { target: env.VITE_PROXY_TARGET || 'http://localhost:5183', changeOrigin: true },
  };

  return {
    base: env.VITE_BASE_PATH || '/',
    server: { port: 5175, proxy },
    preview: { port: 4175, proxy },
  };
});

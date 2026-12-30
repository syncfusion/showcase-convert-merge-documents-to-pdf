import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Send API requests to the conversion service, so the browser stays on one origin.
  const proxy = {
    '/Merge': { target: env.VITE_PROXY_TARGET || 'http://localhost:5183', changeOrigin: true },
  };

  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [vue()],
    server: { port: 5174, proxy },
    preview: { port: 4174, proxy },
  };
});

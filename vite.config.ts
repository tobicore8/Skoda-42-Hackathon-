import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Same PORT as the API: from the shell or .env.
  const apiPort = loadEnv(mode, process.cwd(), '').PORT ?? '3001';
  return {
    root: 'src/web',
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': `http://localhost:${apiPort}` },
    },
    build: { outDir: '../../dist/web', emptyOutDir: true },
  };
});

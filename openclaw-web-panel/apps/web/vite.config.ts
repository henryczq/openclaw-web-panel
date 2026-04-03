import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 1893,
    proxy: {
      '/api': {
        // Use IPv4 loopback explicitly to avoid Windows localhost resolution
        // causing intermittent ECONNRESET/ECONNREFUSED during local dev.
        target: 'http://127.0.0.1:3100',
        changeOrigin: true,
      },
    },
  },
});

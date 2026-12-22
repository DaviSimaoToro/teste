import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { api } from './server/api.ts';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'kutz-api',
      configureServer(server) { server.middlewares.use(api); },
      configurePreviewServer(server) { server.middlewares.use(api); },
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ }] },
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4174, strictPort: true },
});

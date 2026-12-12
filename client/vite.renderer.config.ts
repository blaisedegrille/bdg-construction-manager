import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // index.tsx awaits the saved session before rendering.
  build: { target: 'esnext' },
  // The API's CORS list names this origin, so never silently fall back to another port.
  server: { port: 5173, strictPort: true },
});

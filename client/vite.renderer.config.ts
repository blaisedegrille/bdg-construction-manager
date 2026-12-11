import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The API's CORS list names this origin, so never silently fall back to another port.
  server: { port: 5173, strictPort: true },
});

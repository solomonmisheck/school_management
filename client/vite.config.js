import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The frontend calls the Express backend directly at http://localhost:4000
// (CORS is enabled server-side), so no dev proxy is needed. To point at a
// different backend, set VITE_API_URL when running the client.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});

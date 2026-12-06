import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend LMS chạy ở cổng 5002 (backend LMS: 3002)
export default defineConfig({
  plugins: [react()],
  server: { port: 5002, strictPort: true, host: true },
  preview: { port: 5002, strictPort: true },
});

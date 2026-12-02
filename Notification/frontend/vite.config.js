import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend Notification chạy ở cổng 5004 (backend Notification: 3004)
export default defineConfig({
  plugins: [react()],
  server: { port: 5004, strictPort: true, host: true },
  preview: { port: 5004, strictPort: true },
});

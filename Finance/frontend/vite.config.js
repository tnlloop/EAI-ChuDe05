import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend Finance chạy ở cổng 5003 (backend Finance: 3003)
export default defineConfig({
  plugins: [react()],
  server: { port: 5003, strictPort: true, host: true },
  preview: { port: 5003, strictPort: true },
});

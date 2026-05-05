import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  // 앱 빌드 시 base를 '/'로 고정 (Capacitor는 로컬 파일 서빙)
  base: mode === 'app' ? '/' : '/',
  envFiles: mode === 'app'
    ? ['.env.app', '.env.local']
    : ['.env.local'],
}));

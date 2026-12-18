import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_OFFLINE_DEMO': JSON.stringify(env.VITE_OFFLINE_DEMO || 'false'),
      'import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS': JSON.stringify(env.VITE_ENABLE_DEMO_ACCOUNTS || 'false')
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true
        }
      }
    }
  };
});

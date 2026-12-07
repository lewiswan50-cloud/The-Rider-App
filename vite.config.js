import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/api/places': {
        target: 'https://nominatim.openstreetmap.org',
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL(path, 'http://localhost');
          const type = url.searchParams.get('type') || 'search';
          url.pathname = '/' + type;
          url.searchParams.delete('type');
          return url.pathname + url.search;
        },
        configure: (proxy) => proxy.on('proxyReq', (request) => {
          request.setHeader('User-Agent', 'RuiruRide/1.0 (Ruiru-Juja guest ride booking)');
          request.setHeader('Referer', 'http://localhost:5173/');
        }),
      },
    },
  },
});


import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'LiquidGov',
        short_name: 'LiquidGov',
        description: 'Autonomous Voluntary Governance Protocol',
        theme_color: '#1e293b',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // Overridable so the dashboard can proxy to a non-default API port.
        // Port 3000 is frequently occupied by other projects on shared dev
        // machines (observed 2026-12-07). Usage:
        //   LIQUIDGOV_API_URL=http://localhost:3137 npm run dev
        target: process.env.LIQUIDGOV_API_URL || 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      // socket.io live updates (PROPOSAL_UPDATED events from useDashboard).
      // Without this rule /socket.io/* hits Vite's SPA fallback and returns
      // index.html instead of the Engine.IO handshake, so the dashboard
      // silently loses live updates in the real dev/deploy path (the client's
      // io() targets the page origin, not the API port). ws:true forwards the
      // WebSocket upgrade as well as the long-polling requests. Found by the
      // 2026-12-08 CDP audit: direct API handshake works, proxied one was HTML.
      '/socket.io': {
        target: process.env.LIQUIDGOV_API_URL || 'http://localhost:3000',
        ws: true,
        changeOrigin: true
      }
    }
  }
})

import path from "path"
import react from "@vitejs/plugin-react"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: false,
      devOptions: { enabled: true },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/, /\/sw\.js$/, /\/workbox-/, /\/manifest\.json$/],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react-dom/client"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('react-router')) return 'react-vendor'
          if (id.includes('@tanstack/react-query')) return 'query'
          if (id.includes('@radix-ui') || id.includes('vaul') || id.includes('lucide-react')) return 'ui'
          // TipTap/editor kept in main bundle to avoid React.Children undefined (chunk load order)
        },
      },
    },
  },
  server: {
    port: 5173,
    // ⚠️ Прокси удален - бэкенд теперь полностью на Supabase
    // Все API вызовы идут напрямую через @supabase/supabase-js
  },
})


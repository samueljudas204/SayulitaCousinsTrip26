import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// base "./" so the build works under GitHub Pages' /<repo>/ path.
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Sayulita Trip",
        short_name: "Sayulita",
        description: "Map, surf, bars, food and plans for the Dec 2026 Sayulita trip.",
        theme_color: "#0c7c74",
        background_color: "#f3f6f4",
        display: "standalone",
        start_url: ".",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,json}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            // map tiles, fonts and sprites: keep a big offline cache for weak signal in Mexico
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\/.*/,
            handler: "CacheFirst",
            options: { cacheName: "map-tiles", expiration: { maxEntries: 6000, maxAgeSeconds: 60 * 60 * 24 * 45 }, cacheableResponse: { statuses: [0, 200] } }
          },
          {
            urlPattern: /^https:\/\/(marine-)?api\.open-meteo\.com\/.*/,
            handler: "NetworkFirst",
            options: { cacheName: "surf-forecast", networkTimeoutSeconds: 6, expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 3 } }
          },
          {
            urlPattern: /^https:\/\/(lh3\.googleusercontent\.com|places\.googleapis\.com)\/.*/,
            handler: "CacheFirst",
            options: { cacheName: "place-photos", expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 }, cacheableResponse: { statuses: [0, 200] } }
          }
        ]
      }
    })
  ]
});

import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";           // 如果你用 React
import { VitePWA } from 'vite-plugin-pwa';

// 如果你原本有 tailwindcss 或 viteSingleFile，也保留
// import tailwindcss from "@tailwindcss/vite";
// import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  base: './',  // 非常重要！讓打包後的路徑相對（PWA 必要）

  plugins: [
    react(),                     // 如果你用 React
    // tailwindcss(),            // 如果有
    // viteSingleFile(),         // 如果有

    VitePWA({
      registerType: 'autoUpdate',  // 自動更新 PWA 版本
      devOptions: {
        enabled: true              // 開發時也啟用 PWA（方便測試）
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', '*.png', '*.svg'],
      manifest: {
        name: '股票買賣記錄',          // 你的 App 名稱
        short_name: '股票記錄',
        description: '港股美股買賣記錄工具',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,json,xls,xlsx}']
      }
    })
  ],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },

  build: {
    target: 'es2015',
    sourcemap: false
  }
});
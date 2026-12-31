import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Fully static PWA: no backend, no API keys. All data lives in
// localStorage on the device.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon-lucky-192.png", "icon-lucky-512.png", "lucky.webp"],
      manifest: {
        name: "Calorie Tracker",
        short_name: "Calories",
        description:
          "Log meals with Lucky from your common foods; calories, protein, sugar and more fill in automatically.",
        theme_color: "#f2788c",
        background_color: "#fff7ec",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          { src: "/icon-lucky-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-lucky-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-lucky-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
});

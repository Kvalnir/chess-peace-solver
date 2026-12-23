import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// ─── IMPORTANT ───────────────────────────────────────────────────────────────
// This matches your GitHub repo name: github.com/Kvalnir/chess-peace-solver
// If you ever rename the repo, update REPO_NAME here and re-upload this file.
// ─────────────────────────────────────────────────────────────────────────────
const REPO_NAME = "chess-peace-solver";

export default defineConfig({
  base: `/${REPO_NAME}/`,

  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",

      manifest: {
        name: "Chess Peace Solver",
        // Home-screen labels are cut off after about 12 characters.
        short_name: "Peace Solver",
        description:
          "Place every chess piece so that none can capture another.",
        theme_color: "#080c10",
        background_color: "#080c10",
        display: "standalone",
        scope: `/${REPO_NAME}/`,
        start_url: `/${REPO_NAME}/`,
        icons: [
          {
            src: `/${REPO_NAME}/icons/icon-192.png`,
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: `/${REPO_NAME}/icons/icon-512.png`,
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
        ],
      },

      workbox: {
        // Everything the app needs offline. The PNG icons are left out: only
        // installing uses them, and they'd double the first visit's download.
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
      },
      includeManifestIcons: false,
    }),
  ],

  build: {
    outDir: "dist",
    sourcemap: false,
  },

  worker: {
    // Vite needs to know workers use ES modules
    format: "es",
  },
});

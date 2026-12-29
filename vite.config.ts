import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import canonicalPublicLinks from "./scripts/seo-canonical-links/plugin.mjs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api": {
        target: "https://www.elpasosbestlawyers.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  plugins: [
    canonicalPublicLinks(),
    react()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));



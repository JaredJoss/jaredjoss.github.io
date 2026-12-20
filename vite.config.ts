import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // Localhost only; run `npm run dev -- --host` to test from another device.
  server: {
    port: 8080,
  },
  // Vite 5's default ("modules"), kept so the Vite 8 upgrade drops no browsers.
  build: {
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
}));

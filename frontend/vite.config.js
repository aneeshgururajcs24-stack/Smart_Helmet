import { defineConfig } from "vite";

// Vite config: our web app lives in src/, static files in public/,
// and the production build goes to dist/ (which Capacitor packages).
export default defineConfig({
  root: "src",
  publicDir: "../public",
  server: { port: 4173, strictPort: true },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});

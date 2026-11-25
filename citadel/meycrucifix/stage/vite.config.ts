import { defineConfig } from "vite";

/**
 * The Pi serves this bundle from a plain static server on 127.0.0.1:8900, so
 * assets are relative. No React plugin: esbuild's automatic JSX is enough for
 * a single-page appliance and keeps the dependency graph at three packages.
 */
export default defineConfig({
  base: "./",
  build: {
    target: "chrome120",
    assetsInlineLimit: 2048,
    sourcemap: false,
    cssCodeSplit: false,
  },
  server: { host: "127.0.0.1", port: 8900, strictPort: true },
});

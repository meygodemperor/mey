import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Localhost-only label studio: no PWA. Binds 127.0.0.1 via `pnpm dev`.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "127.0.0.1",
    port: 5195,
    strictPort: true,
  },
});

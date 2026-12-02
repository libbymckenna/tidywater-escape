import { defineConfig } from "vite";

// Relative base so the build works from a static host, inside Tauri (desktop) or Capacitor (mobile).
export default defineConfig({
  base: "./",
  build: { target: "es2022" },
  test: { include: ["tests/**/*.test.ts"] },
});

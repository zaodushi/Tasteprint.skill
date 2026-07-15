import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? "/",
  plugins: [react()],
  build: {
    sourcemap: false,
    target: "es2022",
    cssCodeSplit: true,
  },
  server: {
    headers: {
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./tests/unit/setup.ts",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    css: true,
  },
});

/// <reference types="vitest/config" />

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import path from "path";

export default defineConfig({
  plugins: [vue()],
  root: "./src",
  build: {
    outDir: "../dist",
    rolldownOptions: {
      input: {
        home: path.resolve(import.meta.dirname, "./src/pages/home.html"),
      },
    },
  },
  publicDir: "../public",
  server: {
    proxy: {
      "^/$": { target: "http://localhost:5173", rewrite: () => "/pages/home.html" },
      "^/api/.*$": "http://localhost:8080/",
      "/socket.io": {
        target: "http://localhost:8080",
        ws: true,
      },
    },
    fs: { allow: ["../.."] },
  },
  test: {
    environment: "jsdom",
    include: ["../tests/**/*.test.ts"],
    coverage: { reporter: "text" },
    cache: false,
  },
});

import { defineConfig } from "tsup";

// Один бандл dist/server.js; зависимости из node_modules (в т. ч. нативные sharp и argon2) не бандлятся.
export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  target: "node22",
  platform: "node",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  splitting: false,
});

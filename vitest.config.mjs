import { defineConfig } from "vite-plus";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/testing/gt-setup.ts"],
    hookTimeout: 120_000,
  },
});

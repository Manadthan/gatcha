import { defineConfig } from "vitest/config";

export default defineConfig({
  // Alias « @/… » lus dans tsconfig.json (pris en charge nativement par Vite).
  resolve: { tsconfigPaths: true },
  test: {
    // Tests unitaires à côté du code ; les tests e2e (tests/e2e) sont lancés par Playwright.
    include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"],
    environment: "node",
  },
});

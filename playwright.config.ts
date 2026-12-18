import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

// iPhone 13 (CLAUDE.md, SPEC v1.1) : écran entier 390 × 844 (Safari plein écran depuis l'icône, US-12), tactile,
// agent Safari iOS.
const iphone13 = {
  ...devices["iPhone 13"],
  viewport: { width: 390, height: 844 },
};

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Pas de trace par défaut (coûteux) ; seulement pour rejouer un test qui a échoué en CI.
    trace: process.env.CI ? "on-first-retry" : "off",
  },
  projects: [
    {
      name: "iphone-13",
      use: { ...iphone13, browserName: "chromium" },
    },
    // WebKit = moteur de Safari, le navigateur de l'iPhone. Lancé seulement en CI : il n'est pas installé dans
    // l'environnement de Claude.
    ...(process.env.CI
      ? [
          {
            name: "iphone-13-webkit",
            use: { ...iphone13, browserName: "webkit" as const },
          },
        ]
      : []),
  ],
  // Teste le build de production, comme sur Vercel.
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

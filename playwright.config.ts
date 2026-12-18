import { defineConfig, devices } from "@playwright/test";
import { SESSION_PROPRIETAIRE } from "./tests/e2e/comptes";

const PORT = 3100;

// iPhone 13 (CLAUDE.md, SPEC v1.1) : écran entier 390 × 844 (Safari plein écran depuis l'icône, US-12), tactile,
// agent Safari iOS.
const iphone13 = {
  ...devices["iPhone 13"],
  viewport: { width: 390, height: 844 },
};

// En local, les variables viennent de .env.local (base Supabase locale, voir .env.example) ; en CI, de la tâche.
try {
  process.loadEnvFile(".env.local");
} catch {
  // Pas de .env.local : variables déjà dans l'environnement (CI).
}

// Tests connectés : session du propriétaire ouverte une fois par connexion.setup.ts.
const connecte = {
  storageState: SESSION_PROPRIETAIRE,
};

export default defineConfig({
  testDir: "tests/e2e",
  // Comptes de test sur la base Supabase locale (jamais la production).
  globalSetup: "./tests/e2e/global-setup.ts",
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
      name: "session",
      testMatch: /.*\.setup\.ts/,
      use: { ...iphone13, browserName: "chromium" },
    },
    {
      name: "iphone-13",
      use: { ...iphone13, ...connecte, browserName: "chromium" },
      dependencies: ["session"],
    },
    // WebKit = moteur de Safari, le navigateur de l'iPhone. Lancé seulement en CI : il n'est pas installé dans
    // l'environnement de Claude.
    ...(process.env.CI
      ? [
          {
            name: "iphone-13-webkit",
            use: {
              ...iphone13,
              ...connecte,
              browserName: "webkit" as const,
            },
            dependencies: ["session"],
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

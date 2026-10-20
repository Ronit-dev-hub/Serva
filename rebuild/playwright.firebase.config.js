import config from "./playwright.config.js";
export default {
  ...config,
  testDir: "tests/firebase",
  webServer: {
    command: "npm run dev -- --port 4175",
    url: "http://127.0.0.1:4175",
    reuseExistingServer: true,
    env: {
      VITE_FIREBASE_API_KEY: "demo-api-key",
      VITE_FIREBASE_AUTH_DOMAIN: "demo-serva-rebuild.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "demo-serva-rebuild",
      VITE_FIREBASE_EMULATORS: "true",
    },
  },
  projects: [
    {
      name: "firebase-desktop",
      use: { viewport: { width: 1440, height: 1000 } },
    },
  ],
  use: { ...config.use, baseURL: "http://127.0.0.1:4175" },
};

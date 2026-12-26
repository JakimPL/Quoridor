import { defineConfig } from "@playwright/test";

import { SERVER_ADDRESS, startCommand, SERVER_PORT, PROJECT_DIRECTORY } from "./tests/browser/server";

export default defineConfig({
  testDir: "tests/browser",
  outputDir: "test-results",
  workers: 3,
  fullyParallel: true,
  reporter: "list",
  timeout: 30_000,
  use: {
    baseURL: SERVER_ADDRESS,
    channel: "chrome",
    headless: true,
    launchOptions: { args: ["--disable-gpu"] },
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: startCommand(SERVER_PORT),
    cwd: PROJECT_DIRECTORY,
    url: `${SERVER_ADDRESS}/api/strengths`,
    reuseExistingServer: false,
  },
});

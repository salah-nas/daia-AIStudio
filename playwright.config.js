import {defineConfig} from "@playwright/test";
import {existsSync} from "node:fs";

const url = "http://127.0.0.1:4175/";
const installed = "/usr/bin/chromium";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  use: {
    baseURL: url, viewport: {width:1366,height:768},
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || (existsSync(installed) ? installed : undefined) },
    screenshot:"only-on-failure", actionTimeout: 5500,
  },
  webServer: {
    command:"npm run preview -- --host 127.0.0.1 --port 4175 --strictPort --bypass-lock",
    url, reuseExistingServer:false
  }
});

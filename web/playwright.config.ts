// Browser tests against the Python server and the built app (design of add-drawing-tools).
// Build first: `npm run build`, then `npm run e2e`.
import { defineConfig, devices } from "@playwright/test";

const PORT = 8765;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "list" : "line",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1200, height: 800 },
    deviceScaleFactor: 2,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 } }],
  webServer: {
    command: `python3 ../server/run.py --host 127.0.0.1 --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    // The server logs every request; a server that does not start shows as a timeout.
    stderr: "ignore",
  },
});

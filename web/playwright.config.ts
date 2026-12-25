// Browser tests against the Python server and the built app (design of add-drawing-tools).
// Build first: `npm run build`, then `npm run e2e`.
import { defineConfig, devices } from "@playwright/test";

// The port of the server the tests start. Two checkouts that run the tests at the same time
// need different ones: MALZEIT_E2E_PORT=8770 npm run e2e.
const PORT = Number(process.env.MALZEIT_E2E_PORT ?? 8765);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`MALZEIT_E2E_PORT is "${process.env.MALZEIT_E2E_PORT}", which is not a port`);
}

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A failed test runs once more and records a trace on that run, so passing tests cost
  // nothing. A test that passes only the second time still fails the run: a flaky test is a
  // bug to fix, not to hide. Locally the same as in CI, so dev/verify.py sees what CI sees.
  retries: 1,
  failOnFlakyTests: true,
  reporter: process.env.CI ? "list" : "line",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1200, height: 800 },
    deviceScaleFactor: 2,
    // The retry of a failed test leaves its trace in test-results/, which CI uploads:
    // npx playwright show-trace test-results/<test>-retry1/trace.zip
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 } }],
  webServer: {
    // A room counts as in use for up to 40 seconds after its test closed the pages, so the tests of rooms
    // alone can have more than the server's usual 100 in use at a time (issue #481).
    command: `python3 ../server/run.py --host 127.0.0.1 --port ${PORT} --max-rooms 1000`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    // The server logs every request; a server that does not start shows as a timeout.
    stderr: "ignore",
  },
});

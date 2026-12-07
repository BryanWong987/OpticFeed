import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3010";

export default defineConfig({
    testDir: "./tests/e2e",
    fullyParallel: false,
    workers: 1,
    reporter: "list",
    use: {
        ...devices["Desktop Chrome"],
        baseURL,
        trace: "retain-on-failure",
    },
    webServer: {
        command: "npm run test:e2e:server",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
    },
});

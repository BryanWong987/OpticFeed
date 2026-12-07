import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { loginAsTestUser } from "./support/auth";
import {
    closeTestDatabase,
    createPendingTopicForTest,
    deleteTopicCreatedByTest,
} from "./support/database";

let pendingTopicTitle: string;

test.beforeEach(async () => {
    pendingTopicTitle = `e2e-pending-${randomUUID()}`;
    await createPendingTopicForTest(pendingTopicTitle);
});

test.afterEach(async () => {
    await deleteTopicCreatedByTest(pendingTopicTitle);
});

test.afterAll(async () => {
    await closeTestDatabase();
});

test("guests cannot show interest in pending topics", async ({ page }) => {
    await page.goto(`/search?q=${encodeURIComponent(pendingTopicTitle)}&type=topics`);

    await expect(
        page.getByRole("heading", { name: pendingTopicTitle, exact: true })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Show Interest" })).toHaveCount(0);
});

test("authenticated users can show interest in pending topics", async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto(`/search?q=${encodeURIComponent(pendingTopicTitle)}&type=topics`);

    await expect(
        page.getByRole("heading", { name: pendingTopicTitle, exact: true })
    ).toBeVisible();
    const showInterest = page.getByRole("button", { name: "Show Interest" });
    await expect(showInterest).toBeVisible();
    await showInterest.click();
    await expect(
        page.getByRole("button", { name: "Interested" })
    ).toBeDisabled();
});

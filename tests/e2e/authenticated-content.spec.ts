import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { loginAsTestUser } from "./support/auth";
import { closeTestDatabase, deleteTopicCreatedByTest } from "./support/database";

let createdTopicTitle: string | undefined;

test.afterEach(async () => {
    await deleteTopicCreatedByTest(createdTopicTitle);
    createdTopicTitle = undefined;
});

test.afterAll(async () => {
    await closeTestDatabase();
});

test("a logged-in user can create a topic and post and revisit both", async ({ page }) => {
    await loginAsTestUser(page);

    await page.goto("/topics");
    const suggestTopicLink = page.getByRole("link", {
        name: "Suggest a Topic",
        exact: true,
    });
    await expect(suggestTopicLink).toBeVisible();
    await suggestTopicLink.click();

    createdTopicTitle = `e2e-test-${randomUUID()}`;
    await page.getByLabel("Topic Name").fill(createdTopicTitle);
    await page.getByRole("radio", { name: "Networking" }).check();
    await page.getByLabel("Topic Body").fill("Topic created by the Playwright test.");
    await page.getByRole("button", { name: "Add Topic" }).click();

    await expect(page).toHaveURL(/\/topics$/);
    await page.getByRole("link", { name: createdTopicTitle }).click();
    await expect(page.getByRole("heading", { name: createdTopicTitle })).toBeVisible();

    await page.getByRole("link", { name: "Create Post" }).click();
    const postTitle = `e2e-post-${randomUUID()}`;
    await page.getByLabel("Post Title").fill(postTitle);
    await page.getByRole("radio", { name: "Discussion" }).check();
    await page.getByLabel("Post Body").fill("Post created by the Playwright test.");
    await page.getByRole("button", { name: "Create Post" }).click();

    await expect(page.getByRole("link", { name: postTitle })).toBeVisible();
    await page.getByRole("link", { name: postTitle }).click();
    await expect(page.getByRole("heading", { name: postTitle })).toBeVisible();
    await expect(
        page
            .getByText("Post created by the Playwright test.", { exact: true })
            .filter({ visible: true })
    ).toBeVisible();
});

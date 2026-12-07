import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { loginAsTestUser } from "./support/auth";
import {
    closeTestDatabase,
    deleteCommentsCreatedByTest,
} from "./support/database";

let createdCommentBodies: string[] = [];

test.afterEach(async () => {
    await deleteCommentsCreatedByTest(createdCommentBodies);
    createdCommentBodies = [];
});

test.afterAll(async () => {
    await closeTestDatabase();
});

test("an authenticated user can create a comment and reply", async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto("/topics/death-row");
    await page.getByRole("link", { name: "Execution Negligence" }).click();

    const commentBody = `e2e-comment-${randomUUID()}`;
    const replyBody = `e2e-reply-${randomUUID()}`;
    createdCommentBodies = [commentBody, replyBody];

    await page.getByLabel("Add Your Comment").fill(commentBody);
    await page.getByRole("button", { name: "Submit Comment" }).click();
    await expect(page.getByText(commentBody, { exact: true })).toBeVisible();

    const comment = page
        .locator("article")
        .filter({ has: page.getByText(commentBody, { exact: true }) });
    await comment.getByRole("button", { name: "Reply" }).click();
    await page.getByPlaceholder("Write a reply...").fill(replyBody);
    await page.getByRole("button", { name: "Submit Reply" }).click();

    await expect(page.getByText(replyBody, { exact: true })).toBeVisible();
});

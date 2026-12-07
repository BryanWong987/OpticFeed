import { expect, test } from "@playwright/test";

test("anonymous users can browse public content but protected pages require login", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: "Trending Posts" })).toBeVisible();

    await page.getByRole("link", { name: "Topics (temporary)" }).click();
    await expect(page.getByRole("heading", { name: "Search News" })).toBeVisible();
    await page.getByRole("link", { name: "Death Row" }).click();
    await expect(page.getByRole("heading", { name: "Death Row" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create Post" })).toHaveCount(0);

    await page.getByRole("link", { name: "Execution Negligence" }).click();
    await expect(page.getByRole("heading", { name: "Execution Negligence" })).toBeVisible();
    await expect(page.getByLabel("Add Your Comment")).not.toBeVisible();
    await expect(page.getByRole("button", { name: "Reply" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const search = page.getByRole("searchbox", { name: "Search" });
    await search.fill("Execution Negligence");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=Execution(?:%20|\+)Negligence/);
    await expect(page.getByRole("link", { name: "Execution Negligence" })).toBeVisible();

    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login$/);

    await page.waitForLoadState("networkidle");
    await page.getByLabel("Username").first().fill("user123");
    await page.getByLabel("Password").first().fill("incorrect-password");
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page.getByText("Invalid username or password.")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/create-topic");
    await expect(page).toHaveURL(/\/login$/);
});

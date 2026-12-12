import { expect, test } from "@playwright/test";

test("anonymous users can browse public content but protected pages require login", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: "Trending Posts" })).toBeVisible();

    await page.getByRole("link", { name: "Topics", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Topics List" })).toBeVisible();
    await expect(
        page.getByRole("link", { name: "Suggest a Topic", exact: true })
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Death Row" }).click();
    await expect(page.getByRole("heading", { name: "Death Row" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create Post" })).toHaveCount(0);

    const postLink = page.getByRole("link", { name: "Execution Negligence" });
    const postCard = postLink.locator("xpath=ancestor::article[1]");
    const initialViewsText = await postCard.getByText(/^Views: \d+$/).textContent();
    const initialViews = Number(initialViewsText?.match(/\d+/)?.[0]);

    await postLink.click();
    await expect(page.getByRole("heading", { name: "Execution Negligence" })).toBeVisible();
    await expect(page.getByText(`Views: ${initialViews + 1}`, { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText(`Views: ${initialViews + 2}`, { exact: true })).toBeVisible();

    await expect(page.getByLabel("Add Your Comment")).not.toBeVisible();
    await expect(page.getByRole("button", { name: "Reply" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

    await page.goto("/topics/death-row");
    const refreshedPostCard = page
        .getByRole("link", { name: "Execution Negligence" })
        .locator("xpath=ancestor::article[1]");
    await expect(
        refreshedPostCard.getByText(`Views: ${initialViews + 2}`, { exact: true })
    ).toBeVisible();

    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const search = page.getByRole("searchbox", { name: "Search" });
    await search.fill("Execution Negligence");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=Execution(?:%20|\+)Negligence/);
    await expect(page.getByRole("link", { name: "Execution Negligence" })).toBeVisible();

    await page.goto("/settings");
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Preferences" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Account" })).toHaveCount(0);

    const themeToggle = page.getByRole("switch", { name: "Toggle dark mode" });
    await expect(themeToggle).toHaveAttribute("aria-checked", "false");
    await themeToggle.click();
    await expect(themeToggle).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(
        page.getByRole("switch", { name: "Toggle dark mode" })
    ).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.goto("/login");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Username").first().fill("user123");
    await page.getByLabel("Password").first().fill("incorrect-password");
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page.getByText("Invalid username or password.")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/create-topic");
    await expect(page).toHaveURL(/\/login$/);
});

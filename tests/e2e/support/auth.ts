import { expect, type Page } from "@playwright/test";

export async function loginAsTestUser(page: Page) {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1000);
    await page.getByLabel("Username").first().fill("user123");
    await page.getByLabel("Password").first().fill("Password_123");
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
}

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loginAsTestUser } from "./support/auth";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoAccessibilityViolations(page: Page) {
    const results = await new AxeBuilder({ page })
        .withTags(wcagTags)
        .analyze();
    const summary = results.violations
        .map((violation) => {
            const targets = violation.nodes
                .map((node) => `  ${node.target.join(", ")}`)
                .join("\n");
            return `${violation.id} (${violation.impact}): ${violation.help}\n${targets}`;
        })
        .join("\n\n");

    expect(summary, "Detected axe accessibility violations").toBe("");
}

async function scanPage(page: Page, path: string, heading: string) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(
        page.getByRole("heading", { name: heading }).first()
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
}

const anonymousPages = [
    { name: "home page", path: "/", heading: "Trending Posts" },
    { name: "topics directory", path: "/topics", heading: "Topics List" },
    {
        name: "topic details",
        path: "/topics/death-row",
        heading: "Death Row",
    },
    {
        name: "search results",
        path: "/search?q=Execution%20Negligence&type=posts",
        heading: "Search News",
    },
    { name: "login and signup", path: "/login", heading: "Welcome Back" },
    { name: "guest settings", path: "/settings", heading: "Settings" },
];

test.describe("Accessibility", () => {
    for (const route of anonymousPages) {
        test(`${route.name} has no WCAG violations`, async ({ page }) => {
            await scanPage(page, route.path, route.heading);
        });
    }

    test("home page has no WCAG violations in dark mode", async ({ page }) => {
        await page.goto("/", { waitUntil: "networkidle" });
        await page.context().addCookies([
            {
                name: "theme",
                value: "dark",
                url: new URL(page.url()).origin,
            },
        ]);
        await page.reload({ waitUntil: "networkidle" });
        await expect(page.locator("html")).toHaveClass(/dark/);
        await expectNoAccessibilityViolations(page);
    });

    test("post details have no WCAG violations for anonymous users", async ({
        page,
    }) => {
        await page.goto("/topics/death-row", { waitUntil: "networkidle" });
        const postLink = page.getByRole("link", {
            name: "Execution Negligence",
            exact: true,
        });
        await expect(postLink).toBeVisible();
        const postUrl = await postLink.getAttribute("href");
        if (!postUrl) {
            throw new Error("The seeded post link has no destination.");
        }

        await scanPage(page, postUrl, "Execution Negligence");
    });

    test("authenticated settings have no WCAG violations", async ({ page }) => {
        await loginAsTestUser(page);
        await scanPage(page, "/settings", "Settings");
        await page.getByRole("button", { name: "Delete Account" }).click();
        await expect(
            page.getByText(/This permanently deletes your account/)
        ).toBeVisible();
        await expectNoAccessibilityViolations(page);
    });

    test("topic submission has no WCAG violations", async ({ page }) => {
        await loginAsTestUser(page);
        await scanPage(page, "/create-topic", "Suggest a News Topic");
    });

    test("post submission has no WCAG violations", async ({ page }) => {
        await loginAsTestUser(page);
        await scanPage(page, "/topics/death-row/create-post", "Create a Post");
    });

    test("authenticated post details have no WCAG violations", async ({
        page,
    }) => {
        await loginAsTestUser(page);
        await page.goto("/topics/death-row", { waitUntil: "networkidle" });
        const postLink = page.getByRole("link", {
            name: "Execution Negligence",
            exact: true,
        });
        await expect(postLink).toBeVisible();
        const postUrl = await postLink.getAttribute("href");
        if (!postUrl) {
            throw new Error("The seeded post link has no destination.");
        }

        await scanPage(page, postUrl, "Execution Negligence");
    });
});

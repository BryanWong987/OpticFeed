import { expect, test, type Page } from "@playwright/test";
import { loginAsTestUser } from "./support/auth";

const anonymousRoutes = [
    { name: "home", path: "/", heading: "Trending Posts" },
    { name: "topics", path: "/topics", heading: "Topics List" },
    {
        name: "topic details",
        path: "/topics/death-row",
        heading: "Death Row",
    },
    {
        name: "post details",
        path: "/topics/death-row/posts/1",
        heading: "Execution Negligence",
    },
    {
        name: "search results",
        path: "/search?q=Execution%20Negligence&type=posts",
        heading: "Search News",
    },
    { name: "login", path: "/login", heading: "Welcome Back" },
    { name: "guest settings", path: "/settings", heading: "Settings" },
    { name: "protected topic form", path: "/create-topic", heading: "Welcome Back" },
    {
        name: "protected post form",
        path: "/topics/death-row/create-post",
        heading: "Welcome Back",
    },
];

const authenticatedRoutes = [
    { name: "account settings", path: "/settings", heading: "Settings" },
    {
        name: "topic submission",
        path: "/create-topic",
        heading: "Suggest a News Topic",
    },
    {
        name: "post submission",
        path: "/topics/death-row/create-post",
        heading: "Create a Post",
    },
    {
        name: "authenticated post details",
        path: "/topics/death-row/posts/1",
        heading: "Execution Negligence",
    },
];

async function expectNoHorizontalOverflow(page: Page, path: string) {
    const { viewportWidth, scrollWidth } = await page.evaluate(() => ({
        viewportWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
    }));

    expect(
        scrollWidth,
        `${path} is ${scrollWidth}px wide in a ${viewportWidth}px viewport`
    ).toBeLessThanOrEqual(viewportWidth);
}

async function expectDesktopHeaderSpacing(page: Page) {
    const spacing = await page.evaluate(() => {
        const logo = document.querySelector("header nav > a");
        const search = document.querySelector("header nav > form[role=search]");
        const links = document.querySelector("header nav > div");

        if (!logo || !search || !links) {
            throw new Error("The header is missing a logo, search, or navigation group.");
        }

        return {
            logoToSearch:
                search.getBoundingClientRect().left - logo.getBoundingClientRect().right,
            searchToLinks:
                links.getBoundingClientRect().left - search.getBoundingClientRect().right,
        };
    });

    expect(spacing.logoToSearch).toBeGreaterThan(100);
    expect(spacing.searchToLinks).toBeGreaterThan(100);
}

for (const width of [375, 1280]) {
    test(`pages fit ${width}px without sideways scrolling and navigation works`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 900 });

        for (const route of anonymousRoutes) {
            await test.step(`${route.name} page`, async () => {
                await page.goto(route.path, { waitUntil: "networkidle" });
                await expect(
                    page.getByRole("heading", { name: route.heading }).first()
                ).toBeVisible();
                await expectNoHorizontalOverflow(page, route.path);
            });
        }

        await page.goto("/", { waitUntil: "networkidle" });
        if (width === 1280) {
            await expectDesktopHeaderSpacing(page);
        }
        await page.getByRole("link", { name: "Topics", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Topics List" })).toBeVisible();
        await expectNoHorizontalOverflow(page, "/topics after Topics navigation");
        await page.getByRole("link", { name: "OpticFeed" }).click();
        await expect(page.getByRole("heading", { name: "Trending Posts" })).toBeVisible();

        await loginAsTestUser(page);
        for (const route of authenticatedRoutes) {
            await test.step(`${route.name} page`, async () => {
                await page.goto(route.path, { waitUntil: "networkidle" });
                await expect(
                    page.getByRole("heading", { name: route.heading }).first()
                ).toBeVisible();
                await expectNoHorizontalOverflow(page, route.path);
            });
        }

        await page.goto("/", { waitUntil: "networkidle" });
        await page.getByRole("link", { name: "Topics", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Topics List" })).toBeVisible();
        await expectNoHorizontalOverflow(page, "/topics after authenticated navigation");
        await page.getByRole("link", { name: "OpticFeed" }).click();
        await expect(page.getByRole("heading", { name: "Trending Posts" })).toBeVisible();
        await expectNoHorizontalOverflow(page, "/ after logo navigation");
    });
}

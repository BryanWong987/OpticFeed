import { expect, test } from "@playwright/test";
import { loginAsTestUser } from "./support/auth";
import {
    closeTestDatabase,
    getProfilePicturePath,
    restoreProfilePicture,
} from "./support/database";

const onePixelPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l3sAAAAASUVORK5CYII=",
    "base64"
);

test.afterAll(async () => {
    await closeTestDatabase();
});

test("a logged-in user can upload a profile picture and invalid images are rejected", async ({ page }) => {
    await loginAsTestUser(page);

    const previousPath = await getProfilePicturePath("user123");

    try {
        await page.goto("/settings");
        const fileInput = page.getByLabel("Choose an image");

        await fileInput.setInputFiles({
            name: "not-an-image.png",
            mimeType: "image/png",
            buffer: Buffer.from("not an image"),
        });
        await page.getByRole("button", { name: "Update Picture" }).click();
        await expect(
            page.getByRole("status").getByText("Please upload a valid JPEG, PNG, or WebP image.")
        ).toBeVisible();

        await fileInput.setInputFiles({
            name: "avatar.png",
            mimeType: "image/png",
            buffer: onePixelPng,
        });
        await page.getByRole("button", { name: "Update Picture" }).click();
        await expect(
            page.getByRole("status").getByText("Your profile picture has been updated.")
        ).toBeVisible();

        const image = page
            .getByAltText("user123's profile picture")
            .filter({ visible: true });
        const uploadedPath = await image.getAttribute("src");
        if (!uploadedPath) {
            throw new Error("The uploaded profile picture was not displayed.");
        }

        await page.reload();
        await expect(image).toHaveAttribute("src", uploadedPath);

        const imageResponse = await page.request.get(uploadedPath);
        expect(imageResponse.ok()).toBe(true);
        await expect.poll(() =>
            image.evaluate((element: HTMLImageElement) => element.naturalWidth)
        ).toBe(1);
    } finally {
        await restoreProfilePicture("user123", previousPath);
    }
});


"use server";

import { cookies } from "next/headers";
import { getCurrentUser, updateUserTheme, type Theme } from "@/app/lib/dal";

export async function saveThemePreference(
    theme: Theme
): Promise<void> {
    // Validate the requested theme.
    if (theme !== "light" && theme !== "dark") {
        throw new Error("Invalid theme preference.");
    }

    // Ensure the user is authenticated.
    const user = await getCurrentUser();

    if (user) {
        await updateUserTheme(user.user_id, theme);
        return;
    }

    // Store guest preferences in a cookie so they survive navigation and reloads.
    const cookieStore = await cookies();
    cookieStore.set("theme", theme, {
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
    });
}

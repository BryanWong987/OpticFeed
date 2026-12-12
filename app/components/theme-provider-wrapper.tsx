
import { cookies } from "next/headers";
import { getCurrentUser, getThemeFromPreferences } from "@/app/lib/dal";
import ThemeProvider from "@/app/components/theme-provider";

import type { ReactNode } from "react";

export default async function ThemeProviderWrapper({
    children,
}: {
    children: ReactNode;
}) {
    const user = await getCurrentUser();
    const savedGuestTheme = (await cookies()).get("theme")?.value;

    const initialTheme = user
        ? getThemeFromPreferences(user.preferences)
        : savedGuestTheme === "dark"
            ? "dark"
            : "light";

    return (
        <ThemeProvider
            key={user?.user_id ?? "guest"}
            initialTheme={initialTheme}
        >
            {children}
        </ThemeProvider>
    );
}

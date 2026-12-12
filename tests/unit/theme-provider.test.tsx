import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeProvider, { useTheme } from "@/app/components/theme-provider";
import { saveThemePreference } from "@/app/actions/preferences";

jest.mock("@/app/actions/preferences", () => ({
    saveThemePreference: jest.fn(),
}));

const saveThemePreferenceMock = jest.mocked(saveThemePreference);

function ThemeControl() {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            type="button"
            role="switch"
            aria-label="Toggle theme"
            aria-checked={theme === "dark"}
            onClick={toggleTheme}
        >
            {theme}
        </button>
    );
}

beforeEach(() => {
    saveThemePreferenceMock.mockReset();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("ThemeProvider", () => {
    it("applies and saves a changed theme", async () => {
        const user = userEvent.setup();
        saveThemePreferenceMock.mockResolvedValue(undefined);

        render(
            <ThemeProvider initialTheme="light">
                <ThemeControl />
            </ThemeProvider>
        );

        await user.click(screen.getByRole("switch", { name: "Toggle theme" }));

        await waitFor(() => {
            expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
            expect(saveThemePreferenceMock).toHaveBeenCalledWith("dark");
        });
        expect(document.documentElement).toHaveClass("dark");
        expect(document.documentElement.style.colorScheme).toBe("dark");
    });

    it("restores the previous theme and logs when saving fails", async () => {
        const user = userEvent.setup();
        const error = new Error("Preference save failed");
        saveThemePreferenceMock.mockRejectedValue(error);
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});

        render(
            <ThemeProvider initialTheme="light">
                <ThemeControl />
            </ThemeProvider>
        );

        await user.click(screen.getByRole("switch", { name: "Toggle theme" }));

        await waitFor(() => {
            expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
            expect(consoleError).toHaveBeenCalledWith(
                "Failed to save theme preference:",
                error
            );
        });
        expect(document.documentElement).not.toHaveClass("dark");
        expect(document.documentElement.style.colorScheme).toBe("light");
    });
});

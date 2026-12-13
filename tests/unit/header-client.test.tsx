import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HeaderClient from "@/app/components/header-client";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ push: mockPush }),
}));

jest.mock("@/app/actions/auth", () => ({
    logout: jest.fn(),
}));

jest.mock("next/link", () => ({
    __esModule: true,
    default: ({
        href,
        children,
        ...props
    }: ComponentProps<"a"> & { href: string }) => (
        <a href={href} {...props}>
            {children}
        </a>
    ),
}));

beforeEach(() => {
    mockPush.mockReset();
});

describe("HeaderClient", () => {
    it("shows guest navigation and sends trimmed, encoded searches", async () => {
        const user = userEvent.setup();
        render(<HeaderClient username={null} imgPath={null} />);

        expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute(
            "href",
            "/login"
        );
        expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
            "href",
            "/settings"
        );

        const search = screen.getByRole("searchbox", { name: "Search" });
        await user.type(search, "  news & updates  ");
        fireEvent.submit(screen.getByRole("search"));

        expect(mockPush).toHaveBeenCalledWith(
            "/search?q=news%20%26%20updates&type=posts"
        );

        await user.clear(search);
        await user.type(search, "   ");
        fireEvent.submit(screen.getByRole("search"));
        expect(mockPush).toHaveBeenCalledTimes(1);
    });

    it("shows the account link and logout action for signed-in users", () => {
        render(
            <HeaderClient
                username="reader"
                imgPath="/api/profile-picture/reader.webp"
            />
        );

        expect(screen.getByRole("link", { name: "reader" })).toHaveAttribute(
            "href",
            "/settings"
        );
        expect(document.querySelector("img")).toHaveAttribute(
            "src",
            "/api/profile-picture/reader.webp"
        );
        expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    });

    it("does not render a profile picture when none is set", () => {
        render(<HeaderClient username="reader" imgPath={null} />);

        expect(document.querySelector("img")).not.toBeInTheDocument();
    });
});

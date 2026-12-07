import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PostForm from "@/app/components/post-form";

jest.mock("@/app/actions/posts", () => ({
    submitPost: jest.fn(),
}));

describe("PostForm", () => {
    it("shows news links only for News posts", async () => {
        const user = userEvent.setup();

        render(<PostForm topicId={1} />);

        expect(screen.getByLabelText("News Links")).toBeInTheDocument();

        await user.click(screen.getByRole("radio", { name: "Discussion" }));

        expect(screen.queryByLabelText("News Links")).not.toBeInTheDocument();

        await user.click(screen.getByRole("radio", { name: "News" }));

        expect(screen.getByLabelText("News Links")).toBeInTheDocument();
    });
});

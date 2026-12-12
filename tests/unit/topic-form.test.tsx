import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TopicForm from "@/app/components/topic-form";

jest.mock("@/app/actions/topics", () => ({
    submitTopic: jest.fn(),
}));

describe("TopicForm", () => {
    it("shows the pending-topic note only for Informative topics", async () => {
        const user = userEvent.setup();

        render(<TopicForm />);

        expect(
            screen.queryByText(/remain pending until three other users/)
        ).not.toBeInTheDocument();

        await user.click(screen.getByRole("radio", { name: "Informative" }));
        expect(
            screen.getByText(/remain pending until three other users/)
        ).toBeInTheDocument();

        await user.click(screen.getByRole("radio", { name: "Networking" }));
        expect(
            screen.queryByText(/remain pending until three other users/)
        ).not.toBeInTheDocument();
    });
});

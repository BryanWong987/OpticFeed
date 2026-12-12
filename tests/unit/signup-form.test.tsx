import { useActionState } from "react";
import { render, screen } from "@testing-library/react";
import SignupForm from "@/app/components/signup-form";

jest.mock("@/app/actions/auth", () => ({
    signup: jest.fn(),
    login: jest.fn(),
}));

jest.mock("react", () => ({
    ...jest.requireActual("react"),
    useActionState: jest.fn(),
}));

const useActionStateMock = useActionState as jest.Mock;

beforeEach(() => {
    useActionStateMock.mockReturnValue([
        {
            errors: {
                password: {
                    errors: [
                        "Be at least 8 characters long",
                        "Contain at least one number.",
                    ],
                },
            },
        },
        jest.fn(),
        false,
    ]);
});

describe("SignupForm", () => {
    it("displays password requirements returned by the signup action", () => {
        render(<SignupForm />);

        expect(screen.getByText("Password must:")).toBeInTheDocument();
        expect(
            screen.getByText("Be at least 8 characters long", { exact: true })
        ).toBeInTheDocument();
        expect(
            screen.getByText("Contain at least one number.", { exact: true })
        ).toBeInTheDocument();
    });
});

import { StrictMode } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import PostViewCounter from "@/app/components/post-view-counter";

const originalFetch = global.fetch;
const fetchMock = jest.fn();

function makeResponse(ok: boolean, status: number): Response {
    return { ok, status } as Response;
}

beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
});

afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
});

describe("PostViewCounter", () => {
    it("counts a mounted view once, including when effects are replayed", async () => {
        let resolveRequest!: (response: Response) => void;
        const request = new Promise<Response>((resolve) => {
            resolveRequest = resolve;
        });
        fetchMock.mockReturnValue(request);

        render(
            <StrictMode>
                <PostViewCounter postId={42} initialViews={7} />
            </StrictMode>
        );

        expect(screen.getByText("Views: 7")).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/posts/42/views",
            { method: "POST" }
        );

        await act(async () => {
            resolveRequest(makeResponse(true, 204));
            await request;
        });

        expect(screen.getByText("Views: 8")).toBeInTheDocument();
    });

    it("keeps the previous count and logs a failed increment", async () => {
        fetchMock.mockResolvedValue(makeResponse(false, 500));
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});

        render(<PostViewCounter postId={42} initialViews={7} />);

        await waitFor(() => {
            expect(consoleError).toHaveBeenCalledWith(
                "Failed to increment post view count:",
                expect.objectContaining({
                    message: "View count request failed: 500",
                })
            );
        });

        expect(screen.getByText("Views: 7")).toBeInTheDocument();
    });
});

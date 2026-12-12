import { incrementPostViews } from "@/app/lib/dal";

export async function POST(
    _request: Request,
    { params }: { params: Promise<{ post_id: string }> }
) {
    const { post_id } = await params;
    const postId = Number(post_id);

    if (!Number.isSafeInteger(postId) || postId <= 0) {
        return new Response("Invalid post ID.", { status: 400 });
    }

    const updated = await incrementPostViews(postId);

    if (!updated) {
        return new Response("Post not found.", { status: 404 });
    }

    return new Response(null, { status: 204 });
}

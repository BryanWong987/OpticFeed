import { Suspense } from "react";
import pool from "@/app/lib/db";
import Link from "next/link";
import { showInterest } from "@/app/actions/topics";
import { getCurrentUser } from "@/app/lib/dal";

type SearchType = "topics" | "posts";

interface Topic {
    topic_id: number;
    title: string;
    slug: string;
    topic_body: string;
    interested_count: number;
}

interface PendingTopic extends Topic {
    is_interested: number;
}

interface Post {
    post_id: number;
    post_type: string;
    title: string;
    post_body: string;
    num_views: number;
    num_comments: number;
    topic_slug: string;
    topic_title: string;
}

type SearchParams = Promise<{
    q?: string;
    type?: string | string[];
}>;

export default async function SearchPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    return (
        <main className="max-w-3xl mx-auto p-6">
            <h1 className="text-3xl font-bold mb-6">
                Search News
            </h1>

            <Suspense fallback={<p>Loading search results...</p>}>
                <SearchResults searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function SearchResults({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    const { q, type } = await searchParams;
    const searchQuery = q?.trim() ?? "";
    const requestedTypes = Array.isArray(type) ? type : type ? [type] : [];
    const selectedTypes = requestedTypes.filter(
        (value): value is SearchType => value === "topics" || value === "posts"
    );

    if (selectedTypes.length === 0) {
        selectedTypes.push("posts");
    }

    let topics: Topic[] = [];
    let posts: Post[] = [];

    if (searchQuery && selectedTypes.includes("topics")) {
        const [rows] = await pool.execute(
            `SELECT topic_id, title, slug, topic_body,
                    COALESCE(interested_count, 0) AS interested_count
             FROM topics
             WHERE status = 'Published'
               AND (title LIKE ? OR topic_body LIKE ?)
             ORDER BY topic_id DESC`,
            [`%${searchQuery}%`, `%${searchQuery}%`]
        );

        topics = rows as Topic[];
    }

    let pendingTopics: PendingTopic[] = [];
    let isAuthenticated = false;

    if (searchQuery && selectedTypes.includes("topics")) {
        const currentUser = await getCurrentUser();
        isAuthenticated = Boolean(currentUser);
        const [rows] = await pool.execute(
            `SELECT topic_id, title, slug, topic_body,
                    COALESCE(interested_count, 0) AS interested_count,
                    COALESCE(
                        JSON_CONTAINS(
                            COALESCE(interested_users, JSON_ARRAY()),
                            CAST(? AS JSON)
                        ),
                        0
                    ) AS is_interested
             FROM topics
             WHERE status = 'Pending'
               AND topic_type = 'Informative'
               AND (title LIKE ? OR topic_body LIKE ?)
             ORDER BY topic_id DESC`,
            [currentUser?.user_id ?? -1, `%${searchQuery}%`, `%${searchQuery}%`]
        );

        pendingTopics = rows as PendingTopic[];
    }

    if (searchQuery && selectedTypes.includes("posts")) {
        const [rows] = await pool.execute(
            `SELECT p.post_id, p.post_type, p.title, p.post_body, p.num_views,
                    (SELECT COUNT(*)
                     FROM comments c
                     WHERE c.post_id = p.post_id) AS num_comments,
                    t.slug AS topic_slug, t.title AS topic_title
             FROM posts p
             JOIN topics t ON t.topic_id = p.topic_id
             WHERE p.title LIKE ? OR p.post_body LIKE ?
             ORDER BY p.post_id DESC`,
            [`%${searchQuery}%`, `%${searchQuery}%`]
        );

        posts = rows as Post[];
    }

    return (
        <>
            <form action="/search" method="GET" className="mb-8">
                <input
                    type="search"
                    name="q"
                    defaultValue={searchQuery}
                    placeholder="Search posts and topics..."
                    className="w-full rounded-lg border border-input-border bg-input-background p-3 text-foreground placeholder:text-placeholder outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                />

                <fieldset className="mt-4 flex gap-6">
                    <legend className="mb-2 font-medium">Search in</legend>
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            name="type"
                            value="topics"
                            defaultChecked={selectedTypes.includes("topics")}
                        />
                        Topics
                    </label>
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            name="type"
                            value="posts"
                            defaultChecked={selectedTypes.includes("posts")}
                        />
                        Posts
                    </label>
                </fieldset>

                <button
                    type="submit"
                    className="mt-3 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    Search
                </button>
            </form>

            {searchQuery && (
                <h2 className="text-xl font-semibold mb-4">
                    Search results for: &quot;{searchQuery}&quot;
                </h2>
            )}

            {!searchQuery ? (
                <p className="text-muted">
                    Enter a search term to find posts or topics.
                </p>
            ) : (
                <>
                    {selectedTypes.includes("posts") && (
                        <section className="mb-8">
                            <h3 className="text-lg font-semibold mb-3">Posts</h3>
                            {posts.length === 0 ? (
                                <p className="text-muted">No posts were found.</p>
                            ) : (
                                <div className="space-y-4">
                                    {posts.map((post) => (
                                        <Link
                                            key={post.post_id}
                                            href={`/topics/${post.topic_slug}/posts/${post.post_id}`}
                                            className="block rounded-lg border border-border bg-surface p-4 hover:bg-surface-secondary"
                                        >
                                            <p className="text-sm text-muted">
                                                {post.post_type} in {post.topic_title} ({post.num_views}{" "}
                                                {post.num_views === 1 ? "view" : "views"},{" "}
                                                {post.num_comments}{" "}
                                                {post.num_comments === 1 ? "comment" : "comments"})
                                            </p>
                                            <h4 className="mt-1 text-xl font-semibold">
                                                {post.title}
                                            </h4>
                                            <p className="mt-2 text-muted line-clamp-2">
                                                {post.post_body}
                                            </p>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {selectedTypes.includes("topics") && (
                        <section className="mb-8">
                            <h3 className="text-lg font-semibold mb-3">Topics</h3>
                            {topics.length === 0 ? (
                                <p className="text-muted">No topics were found.</p>
                            ) : (
                                <div className="space-y-4">
                                    {topics.map((topic) => (
                                        <Link
                                            key={topic.topic_id}
                                            href={`/topics/${topic.slug}`}
                                            className="block rounded-lg border border-border bg-surface p-4 hover:bg-surface-secondary"
                                        >
                                            <h4 className="text-xl font-semibold">
                                                {topic.title}
                                            </h4>
                                            <p className="mt-2 text-muted line-clamp-2">
                                                {topic.topic_body}
                                            </p>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {selectedTypes.includes("topics") && (
                        <section>
                            <h3 className="text-lg font-semibold mb-3">Pending Topics</h3>
                            {pendingTopics.length === 0 ? (
                                <p className="text-muted">No pending topics were found.</p>
                            ) : (
                                <div className="space-y-4">
                                    {pendingTopics.map((topic) => (
                                        <article
                                            key={topic.topic_id}
                                            className="rounded-lg border border-border bg-surface p-4"
                                        >
                                            <h4 className="text-xl font-semibold">
                                                {topic.title}
                                            </h4>
                                            <p className="mt-2 text-muted line-clamp-2">
                                                {topic.topic_body}
                                            </p>
                                            <p className="mt-3 text-sm text-muted">
                                                Interested: {topic.interested_count} / 3
                                            </p>
                                            {isAuthenticated ? (
                                                <form action={showInterest} className="mt-3">
                                                    <input
                                                        type="hidden"
                                                        name="topic_id"
                                                        value={topic.topic_id}
                                                    />
                                                    <button
                                                        type="submit"
                                                        disabled={topic.is_interested === 1}
                                                        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                                    >
                                                        {topic.is_interested === 1
                                                            ? "Interested"
                                                            : "Show Interest"}
                                                    </button>
                                                </form>
                                            ) : (
                                                <p className="mt-3 text-sm text-muted">
                                                    <Link
                                                        href="/login"
                                                        className="text-blue-600 hover:underline dark:text-blue-400"
                                                    >
                                                        Log in
                                                    </Link>{" "}
                                                    to show interest.
                                                </p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}
                </>
            )}
        </>
    );
}

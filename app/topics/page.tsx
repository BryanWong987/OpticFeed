import { connection } from "next/server";
import pool from "@/app/lib/db";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/app/lib/dal";

type Status = "pending" | "approved";

interface Topic {
    topic_id: number;
    type: string;
    title: string;
    slug: string; // slug of topic title (ex. title-in-slug-format)
    status: Status;
    interested_count: number;
    body: string;
}

export default async function Topics() {
    return (
            <main className="max-w-3xl mx-auto p-6">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-3xl font-bold">
                        Topics List
                    </h1>

                    <Suspense fallback={null}>
                        <SuggestTopicLink />
                    </Suspense>
                </div>
    
                <Suspense fallback={<p>Loading search results...</p>}>
                    <TopicsList/>
                </Suspense>
            </main>
        );
}

async function SuggestTopicLink() {
    const user = await getCurrentUser();

    if (!user) {
        return null;
    }

    return (
        <Link
            href="/create-topic"
            className="inline-flex shrink-0 rounded-lg bg-foreground px-4 py-2 font-semibold text-background transition hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2 focus:ring-offset-background"
        >
            Suggest a Topic
        </Link>
    );
}

async function TopicsList() {
    // Tell Next.js to wait for an incoming request before querying the database
    await connection();

    const [rows] = await pool.execute(
        "SELECT * FROM topics ORDER BY topic_id DESC"
    );

    const topics = rows as Topic[];

    return (
        <>
            <div className="space-y-4">
                {topics.map((topic) => (
                    <Link
                        key={topic.topic_id}
                        href={`/topics/${topic.slug}`}
                        className="block rounded-lg border border-border bg-surface p-4 shadow hover:bg-surface-secondary"
                    >
                        <h2 className="text-xl font-semibold">
                            {topic.title}
                        </h2>
                    </Link>
                ))}
            </div>
        </>
    );
}
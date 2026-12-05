import Link from "next/link";
import { connection } from "next/server";
import { getHomePagePosts, getHomePageTopics } from "@/app/lib/dal";
import { Suspense } from "react";

async function PostList() {
  await connection();

  const posts = await getHomePagePosts();

  return (
    <>
      {posts.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-muted">
          No posts to show yet. Check back soon!
        </p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.post_id}
              className="rounded-xl border border-border bg-surface p-5 shadow-sm transition hover:border-foreground/30 hover:shadow-md sm:p-6"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-surface-secondary px-3 py-1 font-medium">
                  {post.post_type}
                </span>
                <Link
                  href={`/topics/${post.topic_slug}`}
                  className="text-muted transition hover:text-foreground hover:underline"
                >
                  {post.topic_title}
                </Link>
              </div>

              <h2 className="text-xl font-semibold tracking-tight">
                <Link
                  href={`/topics/${post.topic_slug}/posts/${post.post_id}`}
                  className="transition hover:underline"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-muted">
                {post.post_body}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted">
                <span>Posted by {post.creator_username}</span>
                <span>{post.num_comments} comments</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

async function TopicsList() {
  await connection();

  const topics = await getHomePageTopics();

  return (
    <>
      {topics.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-muted">
          No local topics are available yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {topics.map((topic) => (
            <Link
              key={topic.topic_id}
              href={`/topics/${topic.slug}`}
              className="group rounded-xl border border-border bg-surface p-5 shadow-sm transition hover:border-foreground/30 hover:bg-surface-secondary hover:shadow-md"
            >
              <h3 className="text-lg font-semibold transition group-hover:underline">
                {topic.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
                {topic.topic_body}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default async function Home() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground">
      <div className="mx-auto max-w-3xl">
        <section className="mb-12 rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="max-w-xl">
            <p className="text-2xl font-bold sm:text-3xl">
              Stay on top of current news.
            </p>
            <p className="text-2xl font-bold sm:text-3xl">
              See all perspectives.
            </p>
            <p className="text-2xl font-bold sm:text-3xl">
              Discuss with locals.
            </p>

            <p className="py-4 text-sm text-muted">
              Login to start connecting with your community today.
            </p>
            <Link
              href="/login"
              aria-label="Login Button"
              className="inline-flex rounded-lg bg-foreground px-4 py-2 font-semibold text-background transition hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2 focus:ring-offset-background"
            >
              Login/Sign Up
            </Link>
          </div>
        </section>

        <section aria-labelledby="trending-posts-heading">
          <div className="mb-5 flex items-center justify-between">
            <h1 id="trending-posts-heading" className="text-2xl font-bold">
              Trending Posts
            </h1>
          </div>

          <Suspense fallback={<p className="text-sm text-muted">Loading posts...</p>}>
            <PostList />
          </Suspense>
        </section>

        <section aria-labelledby="local-topics-heading" className="mt-12">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="local-topics-heading" className="text-2xl font-bold">
              Local Topics
            </h2>
            <Link
              href="/topics"
              className="text-sm font-medium text-muted transition hover:text-foreground hover:underline"
            >
              Browse topics
            </Link>
          </div>

          <Suspense fallback={<p className="text-sm text-muted">Loading topics...</p>}>
            <TopicsList />
          </Suspense>
        </section>

        <section className="mt-12 rounded-2xl border border-border bg-surface p-6 text-center">
          <h2 className="text-2xl font-bold">Suggest a Topic</h2>
          <p className="px-2 py-4 text-sm text-muted">
            Is your topic not listed here? Feel free to suggest a topic of interest!
          </p>
          <Link
            href="/create-topic"
            aria-label="Suggest Topic Button"
            className="inline-flex rounded-lg bg-foreground px-4 py-2 font-semibold text-background transition hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2 focus:ring-offset-background"
          >
            Suggest a Topic
          </Link>
        </section>
      </div>
    </main>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { logout } from "@/app/actions/auth";

interface HeaderClientProps {
    username: string | null;
    imgPath: string | null;
}

export default function HeaderClient({ username, imgPath }: HeaderClientProps) {
    const [query, setQuery] = useState("");
    const router = useRouter();

    function handleSearch(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const search = query.trim();

        if (!search) return;

        router.push(`/search?q=${encodeURIComponent(search)}&type=posts`);
    }

    const navLinkClass =
        "text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:rounded-sm";

    const navButtonClass =
        "text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:rounded-sm";

    return (
        <header className="border-b border-border bg-background">
            <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:flex-nowrap sm:justify-between sm:gap-6 sm:px-6">

                {/* Logo */}
                <Link
                    href="/"
                    className="shrink-0 text-2xl font-bold text-foreground transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:rounded-sm"
                >
                    OpticFeed
                </Link>

                {/* Search */}
                <form
                    onSubmit={handleSearch}
                    role="search"
                    className="order-3 w-full min-w-0 sm:order-none sm:max-w-md sm:flex-1"
                >
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search OpticFeed Posts"
                        aria-label="Search"
                        className="w-full rounded-lg border border-input-border bg-input-background px-4 py-2 text-sm text-foreground placeholder:text-placeholder outline-none transition-colors focus:border-neutral-500 focus:ring-2 focus:ring-neutral-400/20"
                    />
                </form>

                {/* Navigation */}
                <div className="order-2 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:order-none sm:w-auto sm:shrink-0 sm:flex-nowrap sm:justify-normal sm:gap-6">

                    <Link
                        href="/topics"
                        className={navLinkClass}
                    >
                        Topics
                    </Link>

                    {username ? (
                        <>
                            <Link
                                href="/settings"
                                className={`${navLinkClass} flex items-center gap-2`}
                            >
                                {imgPath && (
                                    <Image
                                        src={imgPath}
                                        alt=""
                                        width={32}
                                        height={32}
                                        unoptimized
                                        className="h-8 w-8 rounded-full object-cover"
                                    />
                                )}
                                {username}
                            </Link>

                            <form action={logout}>
                                <button
                                    type="submit"
                                    className={navButtonClass}
                                >
                                    Logout
                                </button>
                            </form>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className={navLinkClass}
                            >
                                Login
                            </Link>

                            <Link
                                href="/settings"
                                className={navLinkClass}
                            >
                                Settings
                            </Link>
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
}

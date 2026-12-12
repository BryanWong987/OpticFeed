"use client";

import { useEffect, useRef, useState } from "react";

interface PostViewCounterProps {
    postId: number;
    initialViews: number;
}

export default function PostViewCounter({
    postId,
    initialViews,
}: PostViewCounterProps) {
    const [views, setViews] = useState(initialViews);
    const hasCountedView = useRef(false);

    useEffect(() => {
        if (hasCountedView.current) {
            return;
        }

        hasCountedView.current = true;

        fetch(`/api/posts/${postId}/views`, { method: "POST" })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`View count request failed: ${response.status}`);
                }

                setViews(initialViews + 1);
            })
            .catch((error: unknown) => {
                console.error("Failed to increment post view count:", error);
            });
    }, [initialViews, postId]);

    return <span>Views: {views}</span>;
}

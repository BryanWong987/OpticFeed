"use client";

import { useActionState, useState } from "react";
import {
    submitTopic,
    type TopicFormState,
} from "@/app/actions/topics";

const initialState: TopicFormState = {};

export default function TopicForm() {
    const [state, formAction, pending] = useActionState(
        submitTopic,
        initialState
    );
    const [topicType, setTopicType] = useState("");

    return (
        <form action={formAction} className="space-y-6">

            {/* Topic Name */}
            <div>
                <label
                    htmlFor="title"
                    className="mb-2 block font-semibold text-foreground"
                >
                    Topic Name
                </label>

                <input
                    id="title"
                    name="title"
                    type="text"
                    maxLength={100}
                    required
                    placeholder="Enter a topic name"
                    className="w-full rounded-lg border border-input-border bg-input-background px-4 py-3 text-foreground placeholder:text-placeholder outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                />

                {state.errors?.title && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {state.errors.title[0]}
                    </p>
                )}
            </div>

            {/* Topic Purpose */}
            <fieldset>
                <legend className="mb-3 font-semibold text-foreground">
                    Topic Purpose
                </legend>

                <ul className="mb-3 list-disc space-y-1 pl-5 text-sm text-foreground">
                    <li>
                        <strong>Networking</strong> topics are designed to connect with other people with similar interests.
                    </li>
                    <li>
                        <strong>Informative</strong> topics are best for current events and news, designed for discussion about the topic.
                    </li>
                </ul>

                <div className="flex flex-col gap-3 sm:flex-row sm:gap-8">
                    <label className="flex items-center gap-2 text-foreground">
                        <input
                            type="radio"
                            name="topic_type"
                            value="Networking"
                            checked={topicType === "Networking"}
                            onChange={() => setTopicType("Networking")}
                            required
                            className="h-4 w-4 accent-blue-600"
                        />
                        Networking
                    </label>

                    <label className="flex items-center gap-2 text-foreground">
                        <input
                            type="radio"
                            name="topic_type"
                            value="Informative"
                            checked={topicType === "Informative"}
                            onChange={() => setTopicType("Informative")}
                            className="h-4 w-4 accent-blue-600"
                        />
                        Informative
                    </label>
                </div>

                {topicType === "Informative" && (
                    <p className="mt-2 text-sm text-foreground">
                        Note: Informative topics will remain pending until three other users show interest.
                    </p>
                )}

                {state.errors?.topic_type && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {state.errors.topic_type[0]}
                    </p>
                )}
            </fieldset>

            {/* Topic Body */}
            <div>
                <label
                    htmlFor="topic_body"
                    className="mb-2 block font-semibold text-foreground"
                >
                    Topic Body
                </label>

                <textarea
                    id="topic_body"
                    name="topic_body"
                    rows={8}
                    maxLength={5000}
                    required
                    placeholder="Describe your suggested topic..."
                    className="w-full resize-y rounded-lg border border-input-border bg-input-background px-4 py-3 text-foreground placeholder:text-placeholder outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                />

                {state.errors?.topic_body && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {state.errors.topic_body[0]}
                    </p>
                )}
            </div>

            {/* General Error */}
            {state.message && (
                <p className="text-sm text-red-600 dark:text-red-400">
                    {state.message}
                </p>
            )}

            {/* Submit */}
            <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {pending ? "Submitting..." : "Add Topic"}
            </button>
        </form>
    );
}
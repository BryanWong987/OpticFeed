"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
    getCurrentUser,
    addTopic,
    incrementTopicInterest,
} from "@/app/lib/dal";

const ShowInterestSchema = z.object({
    topic_id: z.coerce.number().int().positive(),
});

const TopicSchema = z.object({
    title: z.string()
        .trim()
        .min(1, "Please enter a topic name.")
        .max(100, "Topic name must be 100 characters or fewer."),

    topic_type: z.enum(["Networking", "Informative"], {
        error: "Please select a topic purpose.",
    }),

    topic_body: z.string()
        .trim()
        .min(1, "Please enter a topic description.")
        .max(2000, "Topic description must be 2,000 characters or fewer."),
});

export interface TopicFormState {
    message?: string;
    errors?: {
        title?: string[];
        topic_type?: string[];
        topic_body?: string[];
    };
}

export async function submitTopic(
    _prevState: TopicFormState,
    formData: FormData
): Promise<TopicFormState> {
    // Verify authentication on the server.
    const user = await getCurrentUser();

    if (!user) {
        redirect("/login");
    }

    const validatedFields = TopicSchema.safeParse({
        title: formData.get("title"),
        topic_type: formData.get("topic_type"),
        topic_body: formData.get("topic_body"),
    });

    if (!validatedFields.success) {
        return {
            errors: z.flattenError(validatedFields.error).fieldErrors,
        };
    }

    const { title, topic_type, topic_body } = validatedFields.data;
    
    try {
        if (topic_type === "Informative") {
            await addTopic(user.user_id, title, topic_type, "Pending", 0, topic_body);
        } else { // Networking
            await addTopic(user.user_id, title, topic_type, "Published", null, topic_body);
        }
    } catch (error) {
        console.error("Failed to submit topic:", error);

        return {
            message: "Something went wrong while submitting your topic.",
        };
    }

    redirect("/topics");
}

export async function showInterest(formData: FormData): Promise<void> {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/login");
    }

    const validatedFields = ShowInterestSchema.safeParse({
        topic_id: formData.get("topic_id"),
    });

    if (!validatedFields.success) {
        throw new Error("Invalid topic ID.");
    }

    await incrementTopicInterest(validatedFields.data.topic_id, user.user_id);
    revalidatePath("/search");
}
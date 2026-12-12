// Data Access Layer for managing logged in user sessions on OpticFeed.
import 'server-only';

import pool from '@/app/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { verifySession } from '@/app/lib/session';

export type Theme = "light" | "dark";

// User account information returned to the application.
export interface Account {
    user_id: number;
    username: string;
    email: string;
    preferences: string | null;
    img_path: string | null;
}

// Account information used internally for authentication.
export interface AuthAccount extends Account {
    password: string;
}

export interface Post extends RowDataPacket {
    post_id: number;
    topic_id: number;
    creator_id: number;
    post_type: "News" | "Discussion";
    news_links: string | null;
    title: string;
    num_views: number;
    num_comments: number;
    post_body: string;

    // Additional information from JOINs when needed
    topic_slug: string;
    topic_title: string;
    creator_username: string;
}

export interface HomePagePost extends RowDataPacket {
    post_id: number;
    post_type: "News" | "Discussion";
    title: string;
    post_body: string;
    num_comments: number;
    topic_slug: string;
    topic_title: string;
    creator_username: string;
}

export interface HomePageTopic extends RowDataPacket {
    topic_id: number;
    title: string;
    slug: string;
    topic_body: string;
}


export interface PostComment extends RowDataPacket {
    comment_id: number;
    parent_id: number | null;
    post_id: number;
    user_id: number;
    comment_body: string;
    username: string;
    img_path: string | null;
}



// Retrieve an account using its username. (includes password)
export async function getAuthUserByUsername(
    username: string
): Promise<AuthAccount | null> {

    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT user_id, username, email, password,
                preferences, img_path
         FROM accounts
         WHERE username = ?
         LIMIT 1`,
        [username]
    );

    if (rows.length === 0) {
        return null;
    }

    const user = rows[0];

    return {
        user_id: Number(user.user_id),
        username: user.username,
        email: user.email,
        password: user.password,
        preferences: user.preferences,
        img_path: user.img_path,
    };
}

// Retrieve an account using its user ID.
export async function getUserById(
    user_id: number
): Promise<Account | null> {

    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT user_id, username, email,
                preferences, img_path
         FROM accounts
         WHERE user_id = ?
         LIMIT 1`,
        [user_id]
    );

    if (rows.length === 0) {
        return null;
    }

    const user = rows[0];

    return {
        user_id: Number(user.user_id),
        username: user.username,
        email: user.email,
        preferences: user.preferences,
        img_path: user.img_path,
    };
}

// Retrieve an account using its user ID, including its password hash.
// Only use this function in server-side authentication operations.
export async function getAuthUserById(
    user_id: number
): Promise<AuthAccount | null> {

    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT user_id, username, email, password,
                preferences, img_path
         FROM accounts
         WHERE user_id = ?
         LIMIT 1`,
        [user_id]
    );

    if (rows.length === 0) {
        return null;
    }

    const user = rows[0];

    return {
        user_id: Number(user.user_id),
        username: user.username,
        email: user.email,
        password: user.password,
        preferences: user.preferences,
        img_path: user.img_path,
    };
}


// Update an account's password hash.
export async function updateUserPassword(
    user_id: number,
    hashedPassword: string
): Promise<void> {

    const [result] = await pool.execute<ResultSetHeader>(
        `UPDATE accounts
         SET password = ?
         WHERE user_id = ?`,
        [hashedPassword, user_id]
    );

    if (result.affectedRows === 0) {
        throw new Error("Account not found.");
    }
}

// Insert a new account into MySQL.
export async function addAccount(
    username: string,
    email: string,
    hash: string
): Promise<number> {

    const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO accounts (username, email, password)
         VALUES (?, ?, ?)`,
        [username, email, hash]
    );

    return result.insertId;
}

// Delete an account and the content that depends on it.
export async function deleteUserAccount(userId: number): Promise<void> {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        try {
            const [postRows] = await connection.execute<RowDataPacket[]>(
                `SELECT post_id
                 FROM posts
                 WHERE creator_id = ?`,
                [userId]
            );
            const postIds = postRows.map((row) => Number(row.post_id));

            const comments = new Map<number, number | null>();
            const affectedPostIds = new Set<number>();
            const addComments = (rows: RowDataPacket[]): number[] => {
                const addedIds: number[] = [];

                for (const row of rows) {
                    const commentId = Number(row.comment_id);
                    affectedPostIds.add(Number(row.post_id));

                    if (!comments.has(commentId)) {
                        comments.set(
                            commentId,
                            row.parent_id === null ? null : Number(row.parent_id)
                        );
                        addedIds.push(commentId);
                    }
                }

                return addedIds;
            };

            const [authoredCommentRows] = await connection.execute<RowDataPacket[]>(
                `SELECT comment_id, parent_id, post_id
                 FROM comments
                 WHERE user_id = ?`,
                [userId]
            );
            let frontier = addComments(authoredCommentRows);

            for (let index = 0; index < postIds.length; index += 500) {
                const ownedPostIds = postIds.slice(index, index + 500);
                const [postCommentRows] = await connection.execute<RowDataPacket[]>(
                    `SELECT comment_id, parent_id, post_id
                     FROM comments
                     WHERE post_id IN (${ownedPostIds.map(() => '?').join(', ')})`,
                    ownedPostIds
                );
                frontier.push(...addComments(postCommentRows));
            }

            while (frontier.length > 0) {
                const nextFrontier: number[] = [];

                for (let index = 0; index < frontier.length; index += 500) {
                    const parentIds = frontier.slice(index, index + 500);
                    const [childRows] = await connection.execute<RowDataPacket[]>(
                        `SELECT comment_id, parent_id, post_id
                         FROM comments
                         WHERE parent_id IN (${parentIds.map(() => '?').join(', ')})`,
                        parentIds
                    );

                    for (const row of childRows) {
                        const commentId = Number(row.comment_id);

                        if (!comments.has(commentId)) {
                            comments.set(commentId, Number(row.parent_id));
                            nextFrontier.push(commentId);
                        }
                    }
                }

                frontier = nextFrontier;
            }

            const childCounts = new Map<number, number>();
            for (const commentId of comments.keys()) {
                childCounts.set(commentId, 0);
            }

            for (const parentId of comments.values()) {
                if (parentId !== null && comments.has(parentId)) {
                    childCounts.set(
                        parentId,
                        (childCounts.get(parentId) ?? 0) + 1
                    );
                }
            }

            let leaves = Array.from(childCounts)
                .filter(([, childCount]) => childCount === 0)
                .map(([commentId]) => commentId);

            while (comments.size > 0) {
                if (leaves.length === 0) {
                    throw new Error('Unable to safely delete account comments.');
                }

                for (let index = 0; index < leaves.length; index += 500) {
                    const leafIds = leaves.slice(index, index + 500);
                    await connection.execute(
                        `DELETE FROM comments
                         WHERE comment_id IN (${leafIds.map(() => '?').join(', ')})`,
                        leafIds
                    );

                    for (const commentId of leafIds) {
                        const parentId = comments.get(commentId);
                        comments.delete(commentId);

                        if (parentId !== null && parentId !== undefined && comments.has(parentId)) {
                            const remainingChildren = (childCounts.get(parentId) ?? 0) - 1;
                            childCounts.set(parentId, remainingChildren);

                            if (remainingChildren === 0) {
                                leaves.push(parentId);
                            }
                        }
                    }
                }

                leaves = leaves.filter((commentId) => comments.has(commentId));
            }

            const affectedPostIdList = Array.from(affectedPostIds);
            for (let index = 0; index < affectedPostIdList.length; index += 500) {
                const postIdBatch = affectedPostIdList.slice(index, index + 500);
                await connection.execute(
                    `UPDATE posts
                     SET num_comments = (
                         SELECT COUNT(*)
                         FROM comments c
                         WHERE c.post_id = posts.post_id
                     )
                     WHERE post_id IN (${postIdBatch.map(() => '?').join(', ')})`,
                    postIdBatch
                );
            }

            await connection.execute(
                `DELETE FROM posts
                 WHERE creator_id = ?`,
                [userId]
            );

            const [result] = await connection.execute<ResultSetHeader>(
                `DELETE FROM accounts
                 WHERE user_id = ?`,
                [userId]
            );

            if (result.affectedRows === 0) {
                throw new Error('Account not found.');
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        }
    } finally {
        connection.release();
    }
}

// Retrieve the currently authenticated account.
export async function getCurrentUser(): Promise<Account | null> {

    const session = await verifySession();

    if (!session.isAuth || !session.userId) {
        return null;
    }

    // Retrieve the account from MySQL.
    const user = await getUserById(session.userId);

    return user;
}

// Read the theme preference from an account's preferences JSON.
export function getThemeFromPreferences(
    preferences: string | null
): Theme {
    if (!preferences) {
        return "light";
    }

    try {
        const parsed = JSON.parse(preferences);

        return parsed.theme === "dark" ? "dark" : "light";
    } catch {
        return "light";
    }
}

// Update a user's theme preference.
export async function updateUserTheme(
    userId: number,
    theme: Theme
): Promise<void> {
    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT preferences
         FROM accounts
         WHERE user_id = ?
         LIMIT 1`,
        [userId]
    );

    if (rows.length === 0) {
        throw new Error("Account not found.");
    }

    let preferences: Record<string, unknown> = {};

    if (rows[0].preferences) {
        try {
            const parsed = JSON.parse(rows[0].preferences);

            if (
                parsed !== null &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
            ) {
                preferences = parsed;
            }
        } catch {
            // Existing preferences are not valid JSON.
            // Start with an empty object.
        }
    }

    preferences.theme = theme;

    await pool.execute(
        `UPDATE accounts
         SET preferences = ?
         WHERE user_id = ?`,
        [JSON.stringify(preferences), userId]
    );
}

// Update a user's profile picture path.
export async function updateUserProfilePicture(
    user_id: number,
    img_path: string
): Promise<void> {

    const [result] = await pool.execute<ResultSetHeader>(
        `UPDATE accounts
         SET img_path = ?
         WHERE user_id = ?`,
        [img_path, user_id]
    );

    if (result.affectedRows === 0) {
        throw new Error("Account not found.");
    }
}

// Add a topic to the topics database
export async function addTopic(
    userId: number,
    title: string,
    topic_type: "Networking" | "Informative",
    status: "Pending" | "Published",
    interested_count: number | null,
    topic_body: string
): Promise<number> {
    const title_slug = toSlug(title);


    const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO topics (topic_type, title, slug, status, interested_count, topic_body)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [topic_type, title, title_slug, status, interested_count, topic_body]
    );

    return result.insertId;
}

export async function incrementTopicInterest(
    topicId: number,
    userId: number
): Promise<void> {
    await pool.execute<ResultSetHeader>(
        `UPDATE topics
         SET status = CASE
                 WHEN COALESCE(interested_count, 0) + 1 >= 3 THEN 'Published'
                 ELSE status
             END,
             interested_count = COALESCE(interested_count, 0) + 1,
             interested_users = JSON_ARRAY_APPEND(
                 COALESCE(interested_users, JSON_ARRAY()),
                 '$',
                 ?
             )
         WHERE topic_id = ?
           AND topic_type = 'Informative'
           AND status = 'Pending'
           AND COALESCE(interested_count, 0) < 3
           AND NOT JSON_CONTAINS(
               COALESCE(interested_users, JSON_ARRAY()),
               CAST(? AS JSON)
           )`,
        [userId, topicId, userId]
    );
}

export async function addPost(
    userId: number,
    topicId: number,
    title: string,
    post_type: "News" | "Discussion",
    news_links: string | null,
    post_body: string
): Promise<number> {

    const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO posts (
            topic_id,
            creator_id,
            post_type,
            news_links,
            title,
            num_views,
            num_comments,
            post_body
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            topicId,
            userId,
            post_type,
            news_links,
            title,
            0,
            0,
            post_body
        ]
    );

    return result.insertId;
}


export async function addComment(
    userId: number,
    postId: number,
    parentId: number | null,
    commentBody: string
): Promise<number> {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.execute<ResultSetHeader>(
            `INSERT INTO comments (parent_id, post_id, user_id, comment_body)
             VALUES (?, ?, ?, ?)`,
            [parentId, postId, userId, commentBody]
        );

        await connection.execute(
            `UPDATE posts
             SET num_comments = num_comments + 1
             WHERE post_id = ?`,
            [postId]
        );

        await connection.commit();

        return result.insertId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

// Retrieve a topic using its ID.
export async function getTopicById(
    topicId: number
): Promise<{ topic_id: number; slug: string } | null> {

    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT topic_id, slug
         FROM topics
         WHERE topic_id = ?
         LIMIT 1`,
        [topicId]
    );

    if (rows.length === 0) {
        return null;
    }

    return {
        topic_id: Number(rows[0].topic_id),
        slug: rows[0].slug,
    };
}

// Retrieve all posts associated with a topic
export async function getPostsByTopicId(
    topicId: number
): Promise<Post[]> {

    const [rows] = await pool.execute<Post[]>(
        `SELECT
            post_id,
            topic_id,
            creator_id,
            post_type,
            news_links,
            title,
            num_views,
            (SELECT COUNT(*)
             FROM comments c
             WHERE c.post_id = posts.post_id) AS num_comments,
            post_body
         FROM posts
         WHERE topic_id = ?
         ORDER BY post_id DESC`,
        [topicId]
    );

    return rows;
}

// Retrieve recent posts and their topic and author for the homepage.
export async function getHomePagePosts(): Promise<HomePagePost[]> {
    const [rows] = await pool.execute<HomePagePost[]>(
        `SELECT
            p.post_id,
            p.post_type,
            p.title,
            p.post_body,
            (SELECT COUNT(*)
             FROM comments c
             WHERE c.post_id = p.post_id) AS num_comments,
            t.slug AS topic_slug,
            t.title AS topic_title,
            a.username AS creator_username
         FROM posts p
         INNER JOIN topics t ON p.topic_id = t.topic_id
         INNER JOIN accounts a ON p.creator_id = a.user_id
         WHERE t.status = 'Published'
         ORDER BY p.post_id DESC
         LIMIT 5`
    );

    return rows;
}

// Retrieve published networking topics for the homepage.
export async function getHomePageTopics(): Promise<HomePageTopic[]> {
    const [rows] = await pool.execute<HomePageTopic[]>(
        `SELECT topic_id, title, slug, topic_body
         FROM topics
         WHERE topic_type = 'Networking'
         AND status = 'Published'
         ORDER BY topic_id DESC
         LIMIT 5`
    );

    return rows;
}


// Retrieve an individual post using its ID and topic slug.
export async function getPostById(
    postId: number,
    topicSlug: string
): Promise<Post | null> {

    const [rows] = await pool.execute<Post[]>(
        `SELECT
            p.post_id,
            p.topic_id,
            p.creator_id,
            p.post_type,
            p.news_links,
            p.title,
            p.num_views,
            (SELECT COUNT(*)
             FROM comments c
             WHERE c.post_id = p.post_id) AS num_comments,
            p.post_body,
            t.slug AS topic_slug,
            t.title AS topic_title,
            a.username AS creator_username
         FROM posts p
         INNER JOIN topics t ON p.topic_id = t.topic_id
         INNER JOIN accounts a ON p.creator_id = a.user_id
         WHERE p.post_id = ?
         AND t.slug = ?
         LIMIT 1`,
        [postId, topicSlug]
    );

    if (rows.length === 0) {
        return null;
    }

    return rows[0];
}

export async function incrementPostViews(postId: number): Promise<boolean> {
    const [result] = await pool.execute<ResultSetHeader>(
        `UPDATE posts
         SET num_views = num_views + 1
         WHERE post_id = ?`,
        [postId]
    );

    return result.affectedRows === 1;
}

// Retrieve comments associated with a post.
export async function getCommentsByPostId(
    postId: number
): Promise<PostComment[]> {
    const [rows] = await pool.execute<PostComment[]>(
        `SELECT
            c.comment_id,
            c.parent_id,
            c.post_id,
            c.user_id,
            c.comment_body,
            a.username,
            a.img_path
         FROM comments c
         INNER JOIN accounts a ON c.user_id = a.user_id
         WHERE c.post_id = ?
         ORDER BY c.comment_id ASC`,
        [postId]
    );

    return rows;
}

// Get a comment with the given comment id.
export async function getCommentById(
    commentId: number
): Promise<{ comment_id: number; post_id: number } | null> {
    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT comment_id, post_id
         FROM comments
         WHERE comment_id = ?
         LIMIT 1`,
        [commentId]
    );

    if (rows.length === 0) return null;

    return {
        comment_id: Number(rows[0].comment_id),
        post_id: Number(rows[0].post_id),
    };
}


// Function to transform a string into slug format
// Useful in creating dynamic news links
function toSlug(text: string): string {
    return text
        .toLowerCase()
        .trim()                                // Remove leading/trailing whitespace
        .replace(/[^\w\s-]/g, "")             // Remove all non-word characters (except spaces and dashes)
        .replace(/[\s_]+/g, "-")              // Replace spaces, underscores, and consecutive whitespace with a single dash
        .replace(/^-+|-+$/g, "");             // Remove any leftover leading or trailing dashes
}
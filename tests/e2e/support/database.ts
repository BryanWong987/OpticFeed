import { unlink } from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import type { Pool, RowDataPacket } from "mysql2/promise";

interface TopicRow extends RowDataPacket {
    topic_id: number;
}

interface CreatedCommentRow extends RowDataPacket {
    comment_id: number;
    post_id: number;
}

interface PicturePathRow extends RowDataPacket {
    img_path: string | null;
}

interface UserPictureRow extends PicturePathRow {
    user_id: number;
}

if (process.env.DB_NAME !== "opticfeed_test") {
    throw new Error(
        "Playwright tests require DB_NAME to be exactly opticfeed_test."
    );
}

let pool: Pool | undefined;

function getPool() {
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DB_HOST,
            port: Number.parseInt(process.env.DB_PORT ?? "3306", 10),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            waitForConnections: true,
            connectionLimit: 2,
        });
    }

    return pool;
}

export async function deleteTopicCreatedByTest(title: string | undefined) {
    if (!title) {
        return;
    }

    const database = getPool();
    const [rows] = await database.execute<TopicRow[]>(
        "SELECT topic_id FROM topics WHERE title = ?",
        [title]
    );

    if (rows.length === 0) {
        return;
    }

    const topicId = rows[0].topic_id;
    await database.execute("DELETE FROM posts WHERE topic_id = ?", [topicId]);
    await database.execute("DELETE FROM topics WHERE topic_id = ?", [topicId]);
}

export async function createPendingTopicForTest(title: string) {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await getPool().execute(
        `INSERT INTO topics
            (topic_type, title, slug, status, interested_count, topic_body)
         VALUES ('Informative', ?, ?, 'Pending', 0, ?)`,
        [title, slug, "Pending topic created by the Playwright test."]
    );
}

export async function deleteCommentsCreatedByTest(commentBodies: string[]) {
    if (commentBodies.length === 0) {
        return;
    }

    const database = getPool();
    const [rows] = await database.execute<CreatedCommentRow[]>(
        `SELECT comment_id, post_id
         FROM comments
         WHERE comment_body IN (${commentBodies.map(() => "?").join(", ")})`,
        commentBodies
    );

    if (rows.length === 0) {
        return;
    }

    const connection = await database.getConnection();
    try {
        await connection.beginTransaction();

        const deletedByPost = new Map<number, number>();
        for (const comment of rows.sort((a, b) => b.comment_id - a.comment_id)) {
            const [result] = await connection.execute(
                "DELETE FROM comments WHERE comment_id = ?",
                [comment.comment_id]
            );
            const deletedCount = "affectedRows" in result ? result.affectedRows : 0;
            deletedByPost.set(
                comment.post_id,
                (deletedByPost.get(comment.post_id) ?? 0) + deletedCount
            );
        }

        for (const [postId, deletedCount] of deletedByPost) {
            await connection.execute(
                "UPDATE posts SET num_comments = GREATEST(num_comments - ?, 0) WHERE post_id = ?",
                [deletedCount, postId]
            );
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function getProfilePicturePath(username: string) {
    const [rows] = await getPool().execute<PicturePathRow[]>(
        "SELECT img_path FROM accounts WHERE username = ?",
        [username]
    );

    if (rows.length === 0) {
        throw new Error(`Test account ${username} was not seeded.`);
    }

    return rows[0].img_path;
}

export async function restoreProfilePicture(
    username: string,
    previousPath: string | null
) {
    const [rows] = await getPool().execute<UserPictureRow[]>(
        "SELECT user_id, img_path FROM accounts WHERE username = ?",
        [username]
    );

    if (rows.length === 0) {
        throw new Error(`Test account ${username} was not seeded.`);
    }

    const { user_id: userId, img_path: currentPath } = rows[0];

    if (currentPath === previousPath) {
        return;
    }

    await getPool().execute(
        "UPDATE accounts SET img_path = ? WHERE username = ?",
        [previousPath, username]
    );

    if (typeof currentPath !== "string") {
        return;
    }

    const match = currentPath.match(
        /^\/api\/profile-picture\/(\d+-[a-f0-9]{32}\.(?:jpg|png|webp))$/
    );

    if (!match || !match[1].startsWith(`${userId}-`)) {
        return;
    }

    const directory = process.env.PROFILE_UPLOAD_DIR
        ? path.resolve(process.env.PROFILE_UPLOAD_DIR)
        : path.join(process.cwd(), "uploads", "profile-pictures");

    try {
        await unlink(path.join(directory, match[1]));
    } catch (error) {
        if (
            typeof error !== "object" ||
            error === null ||
            !("code" in error) ||
            error.code !== "ENOENT"
        ) {
            throw error;
        }
    }
}

export async function closeTestDatabase() {
    if (pool) {
        await pool.end();
        pool = undefined;
    }
}

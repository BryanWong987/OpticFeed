import mysql from "mysql2/promise";
import type { RowDataPacket } from "mysql2/promise";

const migrationId = "20261205-add-topic-interested-users";

async function migrate(): Promise<void> {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || "3306"),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 5,
    });

    try {
        await pool.query(
            `CREATE TABLE IF NOT EXISTS schema_migrations (
                migration_id VARCHAR(100) PRIMARY KEY,
                applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            )`
        );

        const [appliedMigrations] = await pool.query<RowDataPacket[]>(
            "SELECT migration_id FROM schema_migrations WHERE migration_id = ?",
            [migrationId]
        );

        if (appliedMigrations.length > 0) {
            console.log(`Migration already applied: ${migrationId}`);
            return;
        }

        const [columns] = await pool.query<RowDataPacket[]>(
            "SHOW COLUMNS FROM topics LIKE 'interested_users'"
        );

        if (columns.length === 0) {
            await pool.query(
                `ALTER TABLE topics
                 ADD COLUMN interested_users JSON NOT NULL DEFAULT (JSON_ARRAY())`
            );
        }

        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();
            await connection.execute(
                `UPDATE topics
                 SET interested_count = 0,
                     interested_users = JSON_ARRAY()
                 WHERE topic_type = 'Informative'
                   AND status = 'Pending'`
            );
            await connection.execute(
                "INSERT INTO schema_migrations (migration_id) VALUES (?)",
                [migrationId]
            );
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        console.log(`Migration applied: ${migrationId}`);
    } finally {
        await pool.end();
    }
}

migrate().catch((error: unknown) => {
    console.error("Database migration failed:", error);
    process.exitCode = 1;
});


import pool from "../config/db.js";

async function testConnection() {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time, current_database() AS database_name"
    );

    console.log("Neon PostgreSQL Connected!");
    console.log("Database:", result.rows[0].database_name);
    console.log("Time:", result.rows[0].current_time);
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testConnection();
console.log(
  "Database host:",
  new URL(process.env.DATABASE_URL).hostname
);
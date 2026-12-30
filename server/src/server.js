import app from "./app.js";
import pool from "./config/db.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, "0.0.0.0", () => {
  console.log(`JobHub API running on port ${env.port} (${env.nodeEnv})`);
  console.log(`Allowed CORS origins: ${env.allowedOrigins.join(", ")}`);
  console.log(`Health check: /api/health`);
});

function shutdown(signal) {
  console.log(`${signal} received. Shutting down JobHub API gracefully...`);
  server.close(async () => {
    try {
      await pool.end();
    } catch {
      // Ignore pool close errors during shutdown
    }
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

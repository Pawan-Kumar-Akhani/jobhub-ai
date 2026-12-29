import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.port, () => {
  console.log(`JobHub API running on http://localhost:${env.port}`);
  console.log(`Health check: http://localhost:${env.port}/api/health`);
});

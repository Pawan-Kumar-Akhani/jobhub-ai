import dotenv from "dotenv";

// Load variables from server/.env into process.env
dotenv.config();

const jwtSecret = process.env.JWT_SECRET?.trim() || "";
const databaseUrl = process.env.DATABASE_URL?.trim() || "";

if (!databaseUrl) {
  throw new Error(
    "Missing DATABASE_URL in environment variables. Please configure your Neon PostgreSQL connection string."
  );
}

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error(
    "Missing or weak JWT_SECRET in environment variables. Please set a secret of at least 32 characters."
  );
}

const clientUrlRaw = process.env.CLIENT_URL || "http://localhost:5173";
const allowedOrigins = clientUrlRaw
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: allowedOrigins[0] || "http://localhost:5173",
  allowedOrigins,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",
  openrouterApiKey: process.env.OPENROUTER_API_KEY?.trim() || "",
  openrouterModel: process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini",
};

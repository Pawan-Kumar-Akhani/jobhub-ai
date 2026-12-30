import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import jobRoutes from "./routes/job.routes.js";
import applicationRoutes from "./routes/application.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Trust first reverse proxy (required on Render so req.ip reflects the real client IP)
app.set("trust proxy", 1);

// Hide framework signature header
app.disable("x-powered-by");

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Allow requests from configured frontend origin(s) (comma-separated supported)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, "");
      if (env.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      const corsError = new Error("Not allowed by CORS.");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// Parse incoming JSON request bodies with a safe size limit
app.use(express.json({ limit: "100kb" }));

// Root endpoint (friendly response when visiting the backend URL directly)
app.get("/", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "JobHub API",
    status: "running",
    health: "/api/health",
  });
});

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "JobHub API",
    status: "healthy",
    environment: env.nodeEnv,
    aiConfigured: Boolean(env.openrouterApiKey),
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Job listing and management routes
app.use("/api/jobs", jobRoutes);

// Job application routes
app.use("/api/applications", applicationRoutes);

// Admin moderation & analytics routes
app.use("/api/admin", adminRoutes);

// AI Career Chatbot routes (OpenRouter proxy)
app.use("/api/chat", chatRoutes);

// 404 and error handlers (must stay after all routes)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

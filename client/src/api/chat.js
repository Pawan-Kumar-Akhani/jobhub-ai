import { apiClient } from "./client.js";

/**
 * GET /api/chat/status — Checks whether OpenRouter is configured server-side.
 */
export async function getChatStatusApi() {
  const { data } = await apiClient.get("/api/chat/status");
  return data;
}

/**
 * POST /api/chat — Sends a message and session history to the backend OpenRouter proxy.
 * Uses a 60s timeout to handle both Render free-tier cold starts and LLM completion time.
 */
export async function sendChatMessageApi(message, history = []) {
  const { data } = await apiClient.post(
    "/api/chat",
    { message, history },
    { timeout: 60000 }
  );
  return data;
}

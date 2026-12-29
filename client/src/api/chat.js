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
 * Uses a 30s timeout because LLM completions may take longer than standard DB queries.
 */
export async function sendChatMessageApi(message, history = []) {
  const { data } = await apiClient.post(
    "/api/chat",
    { message, history },
    { timeout: 30000 }
  );
  return data;
}

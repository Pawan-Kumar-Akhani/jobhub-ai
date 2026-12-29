import { apiClient } from "./client.js";

/**
 * POST /api/auth/register
 * Registers a new seeker or employer account.
 */
export async function registerApi(payload) {
  const { data } = await apiClient.post("/api/auth/register", payload);
  return data;
}

/**
 * POST /api/auth/login
 * Authenticates an existing user (seeker, employer, or admin).
 */
export async function loginApi(credentials) {
  const { data } = await apiClient.post("/api/auth/login", credentials);
  return data;
}

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile using the attached Bearer JWT.
 */
export async function getMeApi() {
  const { data } = await apiClient.get("/api/auth/me");
  return data;
}

/**
 * POST /api/auth/logout
 * Notifies the backend of logout (stateless JWT is cleared client-side).
 */
export async function logoutApi() {
  const { data } = await apiClient.post("/api/auth/logout");
  return data;
}

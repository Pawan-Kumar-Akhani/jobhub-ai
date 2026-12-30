import axios from "axios";

// Base URL comes from client/.env or Vercel environment variables (never put secrets in VITE_ variables)
const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
if (!rawApiUrl && import.meta.env.PROD) {
  console.error(
    "Missing VITE_API_URL environment variable. Set it in Vercel to your Render backend URL."
  );
}
export const API_BASE_URL = (rawApiUrl || "http://localhost:5000").replace(/\/$/, "");

const TOKEN_STORAGE_KEY = "jobhub_token";

// Token storage helpers (localStorage for this MVP's Bearer-token flow)
export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g., private browsing restrictions)
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}

// Optional callback registered by AuthContext to clear session on 401 responses
let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// Shared Axios instance for all API requests (45s timeout accommodates Render free-tier cold starts)
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 45000,
});

// Request interceptor: attach JWT Bearer token automatically when present
apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: normalize errors and handle expired/invalid tokens
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthAttempt =
      url.includes("/api/auth/login") || url.includes("/api/auth/register");

    if (status === 401 && !isAuthAttempt && typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    }

    const message =
      error.response?.data?.error ||
      (error.code === "ECONNABORTED"
        ? "Request timed out. Please try again."
        : error.request
        ? "Could not reach the backend API. Make sure the server is running."
        : error.message || "An unexpected error occurred.");

    const normalized = new Error(message);
    normalized.status = status;
    return Promise.reject(normalized);
  }
);

// Existing health check helper (preserved from Step 1)
export async function checkApiHealth() {
  const { data } = await apiClient.get("/api/health");
  return data;
}

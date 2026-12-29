import { env } from "../config/env.js";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_CONTENT_LENGTH = 2000;
const MAX_TOTAL_CHARS = 12000;
const ALLOWED_ROLES = new Set(["user", "assistant"]);

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateBuckets = new Map();

const SYSTEM_PROMPT = `You are JobHub AI, a helpful career assistant built into JobHub – AI Powered Job Portal.
You help users with:
- Job searching strategies, career paths, and skill development (especially for tech and general roles)
- Writing and improving CVs/resumes and cover letters
- Preparing for interviews (common questions, behavioral STAR method, technical prep)
- Navigating the JobHub platform:
  * Job seekers can register, browse/search/filter open jobs on /jobs, view job details, apply with a cover letter and resume link, and track application status (pending, reviewed, accepted, rejected) on /seeker/applications.
  * Employers can register, post/edit/close/delete jobs on /employer/dashboard, view applicants, and update application statuses.
  * Admins can view platform statistics and manage users and jobs on /admin/dashboard.
Keep answers concise, practical, structured (using short bullet points when helpful), and encouraging.
Do not fabricate specific live job listings, salaries, or user records that are not provided to you. If a user asks for live jobs on JobHub, direct them to the Browse Jobs page (/jobs).`;

function checkRateLimit(clientKey) {
  const now = Date.now();
  const bucket = rateBuckets.get(clientKey);

  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(clientKey, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true };
  }

  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  bucket.count += 1;
  return { allowed: true };
}

/**
 * GET /api/chat/status
 * Reports whether the OpenRouter API key is configured on the server.
 * Never exposes the API key itself.
 */
export function getChatStatus(_req, res) {
  return res.status(200).json({
    ok: true,
    configured: Boolean(env.openrouterApiKey),
    model: env.openrouterModel,
  });
}

/**
 * POST /api/chat
 * Proxies career chat messages securely to OpenRouter using server-side env vars.
 */
export async function sendChatMessage(req, res, next) {
  try {
    const clientKey = req.ip || req.socket?.remoteAddress || "unknown";
    const rateCheck = checkRateLimit(clientKey);
    if (!rateCheck.allowed) {
      res.setHeader("Retry-After", String(rateCheck.retryAfterSec));
      return res.status(429).json({
        ok: false,
        error: `Too many requests. Please wait ${rateCheck.retryAfterSec} seconds and try again.`,
      });
    }

    const body = req.body ?? {};
    const rawMessage = body.message;

    if (typeof rawMessage !== "string") {
      return res.status(400).json({
        ok: false,
        error: "Please enter a message to send.",
      });
    }

    const message = rawMessage.trim();
    if (!message) {
      return res.status(400).json({
        ok: false,
        error: "Message cannot be empty.",
      });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        ok: false,
        error: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const sanitizedHistory = [];
    let totalChars = message.length;

    // Keep only the most recent valid turns within character limits
    for (const entry of rawHistory.slice(-MAX_HISTORY_ITEMS)) {
      if (!entry || typeof entry !== "object") continue;
      const role = typeof entry.role === "string" ? entry.role.trim().toLowerCase() : "";
      const content = typeof entry.content === "string" ? entry.content.trim() : "";
      if (!ALLOWED_ROLES.has(role) || !content) continue;

      const clipped = content.slice(0, MAX_HISTORY_CONTENT_LENGTH);
      if (totalChars + clipped.length > MAX_TOTAL_CHARS) continue;

      sanitizedHistory.push({ role, content: clipped });
      totalChars += clipped.length;
    }

    if (!env.openrouterApiKey) {
      return res.status(503).json({
        ok: false,
        code: "AI_NOT_CONFIGURED",
        error:
          "AI chatbot is not configured yet. Please add your OPENROUTER_API_KEY in server/.env and restart the backend server.",
      });
    }

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...sanitizedHistory,
      { role: "user", content: message },
    ];

    let upstreamResponse;
    try {
      upstreamResponse = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.openrouterApiKey}`,
          "HTTP-Referer": env.clientUrl,
          "X-Title": "JobHub AI Career Assistant",
        },
        body: JSON.stringify({
          model: env.openrouterModel,
          messages,
          temperature: 0.7,
          max_tokens: 700,
        }),
        signal: AbortSignal.timeout(25000),
      });
    } catch (fetchError) {
      const isTimeout =
        fetchError?.name === "TimeoutError" || fetchError?.name === "AbortError";
      return res.status(504).json({
        ok: false,
        error: isTimeout
          ? "The AI service took too long to respond. Please try again."
          : "Could not reach the OpenRouter AI service. Please try again shortly.",
      });
    }

    const data = await upstreamResponse.json().catch(() => null);

    if (!upstreamResponse.ok) {
      const upstreamStatus = upstreamResponse.status;
      if (upstreamStatus === 401 || upstreamStatus === 403) {
        return res.status(502).json({
          ok: false,
          error:
            "OpenRouter rejected the server API key. Please verify OPENROUTER_API_KEY in server/.env.",
        });
      }
      if (upstreamStatus === 429) {
        return res.status(429).json({
          ok: false,
          error: "OpenRouter rate limit reached. Please wait a moment and try again.",
        });
      }
      if (upstreamStatus === 402) {
        return res.status(502).json({
          ok: false,
          error: "OpenRouter account credits are insufficient for this request.",
        });
      }
      const detail =
        typeof data?.error?.message === "string"
          ? data.error.message
          : "AI service returned an error.";
      return res.status(502).json({
        ok: false,
        error: `AI request failed: ${detail}`,
      });
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({
        ok: false,
        error: "The AI service returned an empty response. Please try again.",
      });
    }

    return res.status(200).json({
      ok: true,
      reply,
      model: data?.model || env.openrouterModel,
    });
  } catch (error) {
    return next(error);
  }
}

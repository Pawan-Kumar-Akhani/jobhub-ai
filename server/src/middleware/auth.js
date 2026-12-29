import pool from "../config/db.js";
import { verifyToken } from "../utils/jwt.js";

/**
 * Authentication middleware.
 * Expects header: Authorization: Bearer <token>
 * Attaches the authenticated user (without password_hash) to req.user.
 */
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      ok: false,
      error: "Authentication required. Please provide a Bearer token.",
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      ok: false,
      error: "Authentication token is missing.",
    });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "Session expired. Please log in again."
        : "Invalid authentication token.";

    return res.status(401).json({
      ok: false,
      error: message,
    });
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({
      ok: false,
      error: "Invalid authentication token payload.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, email, role, company_name, headline, bio, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        ok: false,
        error: "User account no longer exists.",
      });
    }

    req.user = result.rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
}

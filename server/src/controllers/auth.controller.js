import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { signToken } from "../utils/jwt.js";

const PUBLIC_ROLES = new Set(["seeker", "employer"]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function normalizeOptionalString(value, maxLength) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

/**
 * POST /api/auth/register
 * Public registration for 'seeker' and 'employer' roles only.
 */
export async function register(req, res, next) {
  try {
    const body = req.body ?? {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = normalizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";
    const role = typeof body.role === "string" ? body.role.trim().toLowerCase() : "";

    // Input validation
    if (!name || name.length < 2 || name.length > 150) {
      return res.status(400).json({
        ok: false,
        error: "Name must be between 2 and 150 characters.",
      });
    }

    if (!email || email.length > 255 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        ok: false,
        error: "Please provide a valid email address.",
      });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({
        ok: false,
        error: "Password must be at least 8 characters long.",
      });
    }

    if (password.length > 72) {
      return res.status(400).json({
        ok: false,
        error: "Password cannot exceed 72 characters.",
      });
    }

    if (role === "admin") {
      return res.status(403).json({
        ok: false,
        error: "Admin accounts cannot be created through public registration.",
      });
    }

    if (!PUBLIC_ROLES.has(role)) {
      return res.status(400).json({
        ok: false,
        error: "Role must be either 'seeker' or 'employer'.",
      });
    }

    const companyName =
      role === "employer" ? normalizeOptionalString(body.company_name, 150) : null;
    const headline = normalizeOptionalString(body.headline, 255);
    const bio = normalizeOptionalString(body.bio);

    // Check for existing email before hashing to fail fast
    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        ok: false,
        error: "An account with this email already exists.",
      });
    }

    // Hash password with bcryptjs (10 salt rounds matches seed.js)
    const passwordHash = await bcrypt.hash(password, 10);

    // Explicitly list returned columns so password_hash is never sent
    const result = await pool.query(
      `INSERT INTO users
         (name, email, password_hash, role, company_name, headline, bio)
       VALUES
         ($1, $2, $3, $4, $5, $6, $7)
       RETURNING
         id, name, email, role, company_name, headline, bio, created_at, updated_at`,
      [name, email, passwordHash, role, companyName, headline, bio]
    );

    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({
      ok: true,
      message: "Account registered successfully.",
      token,
      user,
    });
  } catch (error) {
    // PostgreSQL unique constraint violation (race condition safety net)
    if (error.code === "23505") {
      return res.status(409).json({
        ok: false,
        error: "An account with this email already exists.",
      });
    }

    return next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates existing users (seeker, employer, or admin).
 */
export async function login(req, res, next) {
  try {
    const body = req.body ?? {};
    const email = normalizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        error: "Email and password are required.",
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        ok: false,
        error: "Please provide a valid email address.",
      });
    }

    const result = await pool.query(
      `SELECT id, name, email, password_hash, role, company_name, headline, bio, created_at, updated_at
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        ok: false,
        error: "Invalid email or password.",
      });
    }

    const foundUser = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, foundUser.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        ok: false,
        error: "Invalid email or password.",
      });
    }

    // Remove password_hash before returning user data
    const { password_hash: _removed, ...user } = foundUser;
    const token = signToken(user);

    return res.status(200).json({
      ok: true,
      message: "Login successful.",
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 * Protected endpoint returning the currently authenticated user.
 */
export function getMe(req, res) {
  return res.status(200).json({
    ok: true,
    user: req.user,
  });
}

/**
 * POST /api/auth/logout
 * Stateless JWT logout acknowledgement (client discards the stored token).
 */
export function logout(_req, res) {
  return res.status(200).json({
    ok: true,
    message: "Logged out successfully.",
  });
}

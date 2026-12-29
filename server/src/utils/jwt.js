import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

/**
 * Generates a signed JWT containing the user's id (sub) and role.
 * Never store passwords or sensitive personal data inside a JWT payload.
 */
export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

/**
 * Verifies a JWT signature and expiration.
 * Throws a JsonWebTokenError or TokenExpiredError if invalid.
 */
export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

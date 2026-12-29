/**
 * Role-based authorization middleware.
 * Must be used AFTER requireAuth so req.user is already populated.
 *
 * Example: router.post("/", requireAuth, requireRole("employer", "admin"), createJob)
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        ok: false,
        error: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        ok: false,
        error: "Access denied. You do not have permission for this action.",
      });
    }

    return next();
  };
}

import pool from "../config/db.js";

const ALLOWED_ROLES = ["seeker", "employer", "admin"];
const ALLOWED_JOB_STATUSES = ["open", "closed"];

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

/**
 * GET /api/admin/stats
 * Admin-only platform summary statistics from PostgreSQL.
 */
export async function getAdminStats(_req, res, next) {
  try {
    const [usersResult, jobsResult, appsResult] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE role = 'employer')::int AS employers,
           COUNT(*) FILTER (WHERE role = 'seeker')::int AS seekers,
           COUNT(*) FILTER (WHERE role = 'admin')::int AS admins
         FROM users`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'open')::int AS open,
           COUNT(*) FILTER (WHERE status = 'closed')::int AS closed
         FROM jobs`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
           COUNT(*) FILTER (WHERE status = 'reviewed')::int AS reviewed,
           COUNT(*) FILTER (WHERE status = 'accepted')::int AS accepted,
           COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected
         FROM applications`
      ),
    ]);

    return res.status(200).json({
      ok: true,
      stats: {
        users: usersResult.rows[0],
        jobs: jobsResult.rows[0],
        applications: appsResult.rows[0],
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/admin/users
 * Admin-only user listing with optional search & role filters. Never returns password_hash.
 */
export async function getAdminUsers(req, res, next) {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const roleFilter =
      typeof req.query.role === "string" ? req.query.role.trim().toLowerCase() : "";

    if (roleFilter && !ALLOWED_ROLES.includes(roleFilter)) {
      return res.status(400).json({
        ok: false,
        error: `Invalid role filter. Allowed values: ${ALLOWED_ROLES.join(", ")}.`,
      });
    }

    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(
        `(u.name ILIKE $${idx} OR u.email ILIKE $${idx} OR COALESCE(u.company_name, '') ILIKE $${idx})`
      );
    }

    if (roleFilter) {
      values.push(roleFilter);
      conditions.push(`u.role = $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         u.company_name,
         u.headline,
         u.created_at,
         u.updated_at,
         (SELECT COUNT(*)::int FROM jobs j WHERE j.employer_id = u.id) AS jobs_count,
         (SELECT COUNT(*)::int FROM applications a WHERE a.seeker_id = u.id) AS applications_count
       FROM users u
       ${whereClause}
       ORDER BY u.created_at DESC, u.id DESC`,
      values
    );

    return res.status(200).json({
      ok: true,
      users: result.rows,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/admin/users/:id
 * Admin-only user deletion with self-delete and last-admin safeguards.
 */
export async function deleteAdminUser(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid user ID.",
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        ok: false,
        error: "You cannot delete your own admin account.",
      });
    }

    const targetResult = await pool.query(
      "SELECT id, role, email FROM users WHERE id = $1",
      [userId]
    );

    if (targetResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "User not found.",
      });
    }

    if (targetResult.rows[0].role === "admin") {
      const adminCountResult = await pool.query(
        "SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin'"
      );
      if (adminCountResult.rows[0].count <= 1) {
        return res.status(400).json({
          ok: false,
          error: "Cannot delete the last remaining admin account.",
        });
      }
    }

    await pool.query("DELETE FROM users WHERE id = $1", [userId]);

    return res.status(200).json({
      ok: true,
      message: "User deleted successfully.",
      deletedId: userId,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/admin/jobs
 * Admin-only listing of all jobs (open & closed) with employer details and applicant counts.
 */
export async function getAdminJobs(req, res, next) {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const statusFilter =
      typeof req.query.status === "string"
        ? req.query.status.trim().toLowerCase()
        : "";

    if (statusFilter && !ALLOWED_JOB_STATUSES.includes(statusFilter)) {
      return res.status(400).json({
        ok: false,
        error: "Status filter must be either 'open' or 'closed'.",
      });
    }

    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(
        `(j.title ILIKE $${idx} OR j.company ILIKE $${idx} OR j.location ILIKE $${idx} OR u.email ILIKE $${idx})`
      );
    }

    if (statusFilter) {
      values.push(statusFilter);
      conditions.push(`j.status = $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `SELECT
         j.id,
         j.employer_id,
         j.title,
         j.company,
         j.location,
         j.job_type,
         j.category,
         j.salary_min,
         j.salary_max,
         j.status,
         j.created_at,
         j.updated_at,
         u.name AS employer_name,
         u.email AS employer_email,
         COUNT(a.id)::int AS application_count
       FROM jobs j
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN applications a ON a.job_id = j.id
       ${whereClause}
       GROUP BY j.id, u.name, u.email
       ORDER BY j.created_at DESC, j.id DESC`,
      values
    );

    return res.status(200).json({
      ok: true,
      jobs: result.rows,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/admin/jobs/:id/status
 * Admin-only job status moderation (open / closed).
 */
export async function updateAdminJobStatus(req, res, next) {
  try {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid job ID.",
      });
    }

    const status =
      typeof req.body?.status === "string"
        ? req.body.status.trim().toLowerCase()
        : "";

    if (!ALLOWED_JOB_STATUSES.includes(status)) {
      return res.status(400).json({
        ok: false,
        error: "Status must be either 'open' or 'closed'.",
      });
    }

    const result = await pool.query(
      `UPDATE jobs
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, employer_id, title, company, location, job_type, status, updated_at`,
      [status, jobId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    return res.status(200).json({
      ok: true,
      message: `Job marked as ${status}.`,
      job: result.rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/admin/jobs/:id
 * Admin-only job moderation deletion.
 */
export async function deleteAdminJob(req, res, next) {
  try {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid job ID.",
      });
    }

    const result = await pool.query(
      "DELETE FROM jobs WHERE id = $1 RETURNING id",
      [jobId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    return res.status(200).json({
      ok: true,
      message: "Job deleted successfully.",
      deletedId: jobId,
    });
  } catch (error) {
    return next(error);
  }
}

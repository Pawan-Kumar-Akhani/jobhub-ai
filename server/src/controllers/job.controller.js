import pool from "../config/db.js";
import { verifyToken } from "../utils/jwt.js";

const ALLOWED_JOB_TYPES = [
  "Full-time",
  "Part-time",
  "Remote",
  "Internship",
  "Contract",
];
const ALLOWED_STATUSES = ["open", "closed"];

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function parseOptionalNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return NaN;
  return num;
}

function getOptionalUserFromHeader(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const payload = verifyToken(token);
    const id = parsePositiveInt(payload.sub);
    if (!id) return null;
    return { id, role: payload.role };
  } catch {
    return null;
  }
}

function validateJobPayload(body = {}, existing = null) {
  const errors = [];

  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  const rawTitle = has("title") ? body.title : existing?.title;
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (!title || title.length < 3 || title.length > 200) {
    errors.push("Title must be between 3 and 200 characters.");
  }

  const rawCompany = has("company") ? body.company : existing?.company;
  const company = typeof rawCompany === "string" ? rawCompany.trim() : "";
  if (!company || company.length < 2 || company.length > 150) {
    errors.push("Company must be between 2 and 150 characters.");
  }

  const rawLocation = has("location") ? body.location : existing?.location;
  const location = typeof rawLocation === "string" ? rawLocation.trim() : "";
  if (!location || location.length < 2 || location.length > 150) {
    errors.push("Location must be between 2 and 150 characters.");
  }

  const rawJobType = has("job_type") ? body.job_type : existing?.job_type;
  const job_type = typeof rawJobType === "string" ? rawJobType.trim() : "";
  if (!ALLOWED_JOB_TYPES.includes(job_type)) {
    errors.push(
      `Job type must be one of: ${ALLOWED_JOB_TYPES.join(", ")}.`
    );
  }

  const rawCategory = has("category") ? body.category : existing?.category;
  const category =
    typeof rawCategory === "string" && rawCategory.trim()
      ? rawCategory.trim()
      : null;
  if (category && category.length > 100) {
    errors.push("Category cannot exceed 100 characters.");
  }

  const salary_min = has("salary_min")
    ? parseOptionalNumber(body.salary_min)
    : existing?.salary_min !== null && existing?.salary_min !== undefined
    ? Number(existing.salary_min)
    : null;
  const salary_max = has("salary_max")
    ? parseOptionalNumber(body.salary_max)
    : existing?.salary_max !== null && existing?.salary_max !== undefined
    ? Number(existing.salary_max)
    : null;

  if (Number.isNaN(salary_min)) {
    errors.push("Minimum salary must be a valid non-negative number.");
  }
  if (Number.isNaN(salary_max)) {
    errors.push("Maximum salary must be a valid non-negative number.");
  }
  if (
    salary_min !== null &&
    salary_max !== null &&
    !Number.isNaN(salary_min) &&
    !Number.isNaN(salary_max) &&
    salary_max < salary_min
  ) {
    errors.push("Maximum salary must be greater than or equal to minimum salary.");
  }

  const rawDescription = has("description") ? body.description : existing?.description;
  const description = typeof rawDescription === "string" ? rawDescription.trim() : "";
  if (!description || description.length < 10) {
    errors.push("Description must be at least 10 characters long.");
  }

  const rawRequirements = has("requirements")
    ? body.requirements
    : existing?.requirements;
  const requirements =
    typeof rawRequirements === "string" && rawRequirements.trim()
      ? rawRequirements.trim()
      : null;

  const rawStatus = has("status") ? body.status : existing?.status ?? "open";
  const status = typeof rawStatus === "string" ? rawStatus.trim().toLowerCase() : "open";
  if (!ALLOWED_STATUSES.includes(status)) {
    errors.push("Status must be either 'open' or 'closed'.");
  }

  return {
    errors,
    data: {
      title,
      company,
      location,
      job_type,
      category,
      salary_min,
      salary_max,
      description,
      requirements,
      status,
    },
  };
}

/**
 * GET /api/jobs
 * Public listing of OPEN jobs with search, location, job_type filters and pagination.
 */
export async function getJobs(req, res, next) {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const location =
      typeof req.query.location === "string" ? req.query.location.trim() : "";
    const jobType =
      typeof req.query.job_type === "string" ? req.query.job_type.trim() : "";

    const rawPage = req.query.page !== undefined ? Number(req.query.page) : 1;
    const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 10;

    if (!Number.isInteger(rawPage) || rawPage < 1) {
      return res.status(400).json({
        ok: false,
        error: "Page must be a positive integer.",
      });
    }

    if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 50) {
      return res.status(400).json({
        ok: false,
        error: "Limit must be an integer between 1 and 50.",
      });
    }

    if (jobType && !ALLOWED_JOB_TYPES.includes(jobType)) {
      return res.status(400).json({
        ok: false,
        error: `Invalid job_type. Allowed values: ${ALLOWED_JOB_TYPES.join(", ")}.`,
      });
    }

    const conditions = ["j.status = 'open'"];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(
        `(j.title ILIKE $${idx} OR j.company ILIKE $${idx} OR j.description ILIKE $${idx} OR COALESCE(j.category, '') ILIKE $${idx} OR COALESCE(j.requirements, '') ILIKE $${idx})`
      );
    }

    if (location) {
      values.push(`%${location}%`);
      conditions.push(`j.location ILIKE $${values.length}`);
    }

    if (jobType) {
      values.push(jobType);
      conditions.push(`j.job_type = $${values.length}`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM jobs j ${whereClause}`,
      values
    );
    const total = countResult.rows[0].total;
    const totalPages = total === 0 ? 1 : Math.ceil(total / rawLimit);
    const offset = (rawPage - 1) * rawLimit;

    const listValues = [...values, rawLimit, offset];
    const limitIdx = listValues.length - 1;
    const offsetIdx = listValues.length;

    const jobsResult = await pool.query(
      `SELECT
         j.id, j.employer_id, j.title, j.company, j.location, j.job_type,
         j.category, j.salary_min, j.salary_max, j.description, j.requirements,
         j.status, j.created_at, j.updated_at,
         u.name AS employer_name
       FROM jobs j
       JOIN users u ON u.id = j.employer_id
       ${whereClause}
       ORDER BY j.created_at DESC, j.id DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listValues
    );

    return res.status(200).json({
      ok: true,
      jobs: jobsResult.rows,
      pagination: {
        total,
        page: rawPage,
        limit: rawLimit,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/jobs/my-jobs
 * Protected (employer only): returns all jobs owned by the authenticated employer.
 */
export async function getMyJobs(req, res, next) {
  try {
    const statusFilter =
      typeof req.query.status === "string"
        ? req.query.status.trim().toLowerCase()
        : "";

    if (statusFilter && !ALLOWED_STATUSES.includes(statusFilter)) {
      return res.status(400).json({
        ok: false,
        error: "Status filter must be either 'open' or 'closed'.",
      });
    }

    const values = [req.user.id];
    let statusClause = "";

    if (statusFilter) {
      values.push(statusFilter);
      statusClause = `AND j.status = $${values.length}`;
    }

    const result = await pool.query(
      `SELECT
         j.id, j.employer_id, j.title, j.company, j.location, j.job_type,
         j.category, j.salary_min, j.salary_max, j.description, j.requirements,
         j.status, j.created_at, j.updated_at,
         COUNT(a.id)::int AS application_count
       FROM jobs j
       LEFT JOIN applications a ON a.job_id = j.id
       WHERE j.employer_id = $1 ${statusClause}
       GROUP BY j.id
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
 * GET /api/jobs/:id
 * Public details for an open job. Closed jobs are visible only to their owner or an admin.
 */
export async function getJobById(req, res, next) {
  try {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid job ID.",
      });
    }

    const result = await pool.query(
      `SELECT
         j.id, j.employer_id, j.title, j.company, j.location, j.job_type,
         j.category, j.salary_min, j.salary_max, j.description, j.requirements,
         j.status, j.created_at, j.updated_at,
         u.name AS employer_name
       FROM jobs j
       JOIN users u ON u.id = j.employer_id
       WHERE j.id = $1`,
      [jobId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    const job = result.rows[0];
    if (job.status !== "open") {
      const viewer = getOptionalUserFromHeader(req);
      const canViewClosed =
        viewer && (viewer.role === "admin" || viewer.id === job.employer_id);
      if (!canViewClosed) {
        return res.status(404).json({
          ok: false,
          error: "Job not found.",
        });
      }
    }

    return res.status(200).json({
      ok: true,
      job,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/jobs
 * Protected (employer only): creates a new job listing owned by req.user.id.
 */
export async function createJob(req, res, next) {
  try {
    const { errors, data } = validateJobPayload(req.body ?? {});
    if (errors.length > 0) {
      return res.status(400).json({
        ok: false,
        error: errors[0],
        errors,
      });
    }

    const result = await pool.query(
      `INSERT INTO jobs
         (employer_id, title, company, location, job_type, category,
          salary_min, salary_max, description, requirements, status)
       VALUES
         ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING
         id, employer_id, title, company, location, job_type, category,
         salary_min, salary_max, description, requirements, status,
         created_at, updated_at`,
      [
        req.user.id,
        data.title,
        data.company,
        data.location,
        data.job_type,
        data.category,
        data.salary_min,
        data.salary_max,
        data.description,
        data.requirements,
        data.status,
      ]
    );

    return res.status(201).json({
      ok: true,
      message: "Job posted successfully.",
      job: result.rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/jobs/:id
 * Protected (employer owner only): updates an existing job listing.
 */
export async function updateJob(req, res, next) {
  try {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid job ID.",
      });
    }

    const existingResult = await pool.query("SELECT * FROM jobs WHERE id = $1", [
      jobId,
    ]);

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    const existingJob = existingResult.rows[0];
    if (existingJob.employer_id !== req.user.id) {
      return res.status(403).json({
        ok: false,
        error: "Access denied. You can only edit your own job listings.",
      });
    }

    const { errors, data } = validateJobPayload(req.body ?? {}, existingJob);
    if (errors.length > 0) {
      return res.status(400).json({
        ok: false,
        error: errors[0],
        errors,
      });
    }

    const result = await pool.query(
      `UPDATE jobs
       SET
         title = $1,
         company = $2,
         location = $3,
         job_type = $4,
         category = $5,
         salary_min = $6,
         salary_max = $7,
         description = $8,
         requirements = $9,
         status = $10,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $11
       RETURNING
         id, employer_id, title, company, location, job_type, category,
         salary_min, salary_max, description, requirements, status,
         created_at, updated_at`,
      [
        data.title,
        data.company,
        data.location,
        data.job_type,
        data.category,
        data.salary_min,
        data.salary_max,
        data.description,
        data.requirements,
        data.status,
        jobId,
      ]
    );

    return res.status(200).json({
      ok: true,
      message: "Job updated successfully.",
      job: result.rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/jobs/:id
 * Protected (employer owner only): deletes an existing job listing.
 */
export async function deleteJob(req, res, next) {
  try {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid job ID.",
      });
    }

    const existingResult = await pool.query(
      "SELECT id, employer_id FROM jobs WHERE id = $1",
      [jobId]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    if (existingResult.rows[0].employer_id !== req.user.id) {
      return res.status(403).json({
        ok: false,
        error: "Access denied. You can only delete your own job listings.",
      });
    }

    await pool.query("DELETE FROM jobs WHERE id = $1", [jobId]);

    return res.status(200).json({
      ok: true,
      message: "Job deleted successfully.",
      deletedId: jobId,
    });
  } catch (error) {
    return next(error);
  }
}

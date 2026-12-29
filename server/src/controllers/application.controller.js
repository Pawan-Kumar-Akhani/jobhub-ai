import pool from "../config/db.js";

const ALLOWED_STATUSES = ["pending", "reviewed", "accepted", "rejected"];
const MAX_COVER_LETTER_LENGTH = 3000;
const MAX_RESUME_URL_LENGTH = 2048;

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function validateResumeUrl(value) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, url: null };
  }
  if (typeof value !== "string") {
    return { valid: false, error: "Resume URL must be a string." };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: true, url: null };
  }
  if (trimmed.length > MAX_RESUME_URL_LENGTH) {
    return { valid: false, error: "Resume URL is too long." };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        valid: false,
        error: "Resume URL must start with http:// or https://.",
      };
    }
    return { valid: true, url: trimmed };
  } catch {
    return {
      valid: false,
      error: "Please provide a valid resume URL (starting with http:// or https://).",
    };
  }
}

/**
 * POST /api/applications
 * Protected (seeker only): submits an application to an open job listing.
 */
export async function createApplication(req, res, next) {
  try {
    const body = req.body ?? {};
    const jobId = parsePositiveInt(body.job_id);

    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "A valid job_id is required.",
      });
    }

    const rawCoverLetter =
      body.cover_letter !== undefined && body.cover_letter !== null
        ? body.cover_letter
        : "";

    if (typeof rawCoverLetter !== "string") {
      return res.status(400).json({
        ok: false,
        error: "Cover letter must be text.",
      });
    }

    const coverLetter = rawCoverLetter.trim() || null;
    if (coverLetter && coverLetter.length > MAX_COVER_LETTER_LENGTH) {
      return res.status(400).json({
        ok: false,
        error: `Cover letter cannot exceed ${MAX_COVER_LETTER_LENGTH} characters.`,
      });
    }

    const resumeCheck = validateResumeUrl(body.resume_url);
    if (!resumeCheck.valid) {
      return res.status(400).json({
        ok: false,
        error: resumeCheck.error,
      });
    }

    // Confirm target job exists and is open
    const jobResult = await pool.query(
      "SELECT id, title, status FROM jobs WHERE id = $1",
      [jobId]
    );

    if (jobResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    if (jobResult.rows[0].status !== "open") {
      return res.status(400).json({
        ok: false,
        error: "This job is closed and no longer accepting applications.",
      });
    }

    // Fast duplicate check before insert
    const existingResult = await pool.query(
      "SELECT id FROM applications WHERE job_id = $1 AND seeker_id = $2",
      [jobId, req.user.id]
    );

    if (existingResult.rows.length > 0) {
      return res.status(409).json({
        ok: false,
        error: "You have already applied to this job.",
      });
    }

    const result = await pool.query(
      `INSERT INTO applications (job_id, seeker_id, cover_letter, resume_url, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id, job_id, seeker_id, cover_letter, resume_url, status, created_at`,
      [jobId, req.user.id, coverLetter, resumeCheck.url]
    );

    return res.status(201).json({
      ok: true,
      message: "Application submitted successfully.",
      application: result.rows[0],
    });
  } catch (error) {
    // PostgreSQL unique constraint violation on (job_id, seeker_id)
    if (error.code === "23505") {
      return res.status(409).json({
        ok: false,
        error: "You have already applied to this job.",
      });
    }
    return next(error);
  }
}

/**
 * GET /api/applications/my-applications
 * Protected (seeker only): returns the logged-in seeker's own applications with job summary.
 */
export async function getMyApplications(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
         a.id,
         a.job_id,
         a.seeker_id,
         a.cover_letter,
         a.resume_url,
         a.status,
         a.created_at,
         j.title AS job_title,
         j.company,
         j.location,
         j.job_type,
         j.category,
         j.salary_min,
         j.salary_max,
         j.status AS job_status
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.seeker_id = $1
       ORDER BY a.created_at DESC, a.id DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      ok: true,
      applications: result.rows,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/jobs/:jobId/applications
 * Protected (job owner employer or admin): returns applicants for a specific job.
 * Never exposes password_hash.
 */
export async function getJobApplications(req, res, next) {
  try {
    const jobId = parsePositiveInt(req.params.jobId);
    if (!jobId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid job ID.",
      });
    }

    const jobResult = await pool.query(
      `SELECT id, employer_id, title, company, location, job_type, status
       FROM jobs
       WHERE id = $1`,
      [jobId]
    );

    if (jobResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Job not found.",
      });
    }

    const job = jobResult.rows[0];
    if (req.user.role === "employer" && job.employer_id !== req.user.id) {
      return res.status(403).json({
        ok: false,
        error: "Access denied. You can only view applicants for your own jobs.",
      });
    }

    const appsResult = await pool.query(
      `SELECT
         a.id,
         a.job_id,
         a.seeker_id,
         a.cover_letter,
         a.resume_url,
         a.status,
         a.created_at,
         u.name AS seeker_name,
         u.email AS seeker_email,
         u.headline AS seeker_headline,
         u.bio AS seeker_bio
       FROM applications a
       JOIN users u ON u.id = a.seeker_id
       WHERE a.job_id = $1
       ORDER BY a.created_at DESC, a.id DESC`,
      [jobId]
    );

    return res.status(200).json({
      ok: true,
      job: {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        job_type: job.job_type,
        status: job.status,
      },
      applications: appsResult.rows,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/applications/:id/status
 * Protected (job owner employer or admin): updates application status.
 */
export async function updateApplicationStatus(req, res, next) {
  try {
    const applicationId = parsePositiveInt(req.params.id);
    if (!applicationId) {
      return res.status(400).json({
        ok: false,
        error: "Invalid application ID.",
      });
    }

    const status =
      typeof req.body?.status === "string"
        ? req.body.status.trim().toLowerCase()
        : "";

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        ok: false,
        error: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(", ")}.`,
      });
    }

    const existingResult = await pool.query(
      `SELECT a.id, a.job_id, j.employer_id
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.id = $1`,
      [applicationId]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        error: "Application not found.",
      });
    }

    const existing = existingResult.rows[0];
    if (req.user.role === "employer" && existing.employer_id !== req.user.id) {
      return res.status(403).json({
        ok: false,
        error: "Access denied. You can only review applications for your own jobs.",
      });
    }

    const result = await pool.query(
      `UPDATE applications
       SET status = $1
       WHERE id = $2
       RETURNING id, job_id, seeker_id, cover_letter, resume_url, status, created_at`,
      [status, applicationId]
    );

    return res.status(200).json({
      ok: true,
      message: "Application status updated.",
      application: result.rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

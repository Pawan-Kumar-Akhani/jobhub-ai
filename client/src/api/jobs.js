import { apiClient } from "./client.js";

export const JOB_TYPES = [
  "Full-time",
  "Part-time",
  "Remote",
  "Internship",
  "Contract",
];

/**
 * Formats salary range nicely from PostgreSQL NUMERIC string/number values.
 */
export function formatSalaryRange(salaryMin, salaryMax) {
  const hasMin = salaryMin !== null && salaryMin !== undefined && salaryMin !== "";
  const hasMax = salaryMax !== null && salaryMax !== undefined && salaryMax !== "";

  if (!hasMin && !hasMax) return "Salary not disclosed";

  const fmt = (val) =>
    Number(val).toLocaleString("en-US", { maximumFractionDigits: 0 });

  if (hasMin && hasMax) return `PKR ${fmt(salaryMin)} – ${fmt(salaryMax)}`;
  if (hasMin) return `From PKR ${fmt(salaryMin)}`;
  return `Up to PKR ${fmt(salaryMax)}`;
}

/**
 * GET /api/jobs — Public listing of open jobs with filters & pagination.
 */
export async function getJobsApi(params = {}) {
  const query = {};
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.location?.trim()) query.location = params.location.trim();
  if (params.job_type) query.job_type = params.job_type;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const { data } = await apiClient.get("/api/jobs", { params: query });
  return data;
}

/**
 * GET /api/jobs/:id — Public job details (owner/admin can also view closed jobs).
 */
export async function getJobByIdApi(id) {
  const { data } = await apiClient.get(`/api/jobs/${id}`);
  return data;
}

/**
 * GET /api/jobs/my-jobs — Employer's own jobs (open & closed).
 */
export async function getMyJobsApi(params = {}) {
  const query = {};
  if (params.status) query.status = params.status;
  const { data } = await apiClient.get("/api/jobs/my-jobs", { params: query });
  return data;
}

/**
 * POST /api/jobs — Create a new job listing (employer only).
 */
export async function createJobApi(payload) {
  const { data } = await apiClient.post("/api/jobs", payload);
  return data;
}

/**
 * PUT /api/jobs/:id — Update an existing job listing (owner only).
 */
export async function updateJobApi(id, payload) {
  const { data } = await apiClient.put(`/api/jobs/${id}`, payload);
  return data;
}

/**
 * DELETE /api/jobs/:id — Delete a job listing (owner only).
 */
export async function deleteJobApi(id) {
  const { data } = await apiClient.delete(`/api/jobs/${id}`);
  return data;
}

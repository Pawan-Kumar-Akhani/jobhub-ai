import { apiClient } from "./client.js";

export const APPLICATION_STATUSES = [
  "pending",
  "reviewed",
  "accepted",
  "rejected",
];

export const APPLICATION_STATUS_STYLES = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  reviewed: "border-sky-200 bg-sky-50 text-sky-700",
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

/**
 * POST /api/applications — Submit a job application (seeker only).
 */
export async function createApplicationApi(payload) {
  const { data } = await apiClient.post("/api/applications", payload);
  return data;
}

/**
 * GET /api/applications/my-applications — Current seeker's applications.
 */
export async function getMyApplicationsApi() {
  const { data } = await apiClient.get("/api/applications/my-applications");
  return data;
}

/**
 * GET /api/jobs/:jobId/applications — Applicants for a job (owner employer or admin).
 */
export async function getJobApplicationsApi(jobId) {
  const { data } = await apiClient.get(`/api/jobs/${jobId}/applications`);
  return data;
}

/**
 * PATCH /api/applications/:id/status — Update application status (owner employer or admin).
 */
export async function updateApplicationStatusApi(id, status) {
  const { data } = await apiClient.patch(`/api/applications/${id}/status`, {
    status,
  });
  return data;
}

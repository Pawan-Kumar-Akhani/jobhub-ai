import { apiClient } from "./client.js";

/**
 * GET /api/admin/stats — Admin-only platform summary counts.
 */
export async function getAdminStatsApi() {
  const { data } = await apiClient.get("/api/admin/stats");
  return data;
}

/**
 * GET /api/admin/users — Admin-only list of users with optional search & role filter.
 */
export async function getAdminUsersApi(params = {}) {
  const query = {};
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.role) query.role = params.role;
  const { data } = await apiClient.get("/api/admin/users", { params: query });
  return data;
}

/**
 * DELETE /api/admin/users/:id — Admin-only delete user account.
 */
export async function deleteAdminUserApi(id) {
  const { data } = await apiClient.delete(`/api/admin/users/${id}`);
  return data;
}

/**
 * GET /api/admin/jobs — Admin-only list of all jobs (open & closed).
 */
export async function getAdminJobsApi(params = {}) {
  const query = {};
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.status) query.status = params.status;
  const { data } = await apiClient.get("/api/admin/jobs", { params: query });
  return data;
}

/**
 * PATCH /api/admin/jobs/:id/status — Admin-only toggle open/closed job status.
 */
export async function updateAdminJobStatusApi(id, status) {
  const { data } = await apiClient.patch(`/api/admin/jobs/${id}/status`, {
    status,
  });
  return data;
}

/**
 * DELETE /api/admin/jobs/:id — Admin-only delete job listing.
 */
export async function deleteAdminJobApi(id) {
  const { data } = await apiClient.delete(`/api/admin/jobs/${id}`);
  return data;
}

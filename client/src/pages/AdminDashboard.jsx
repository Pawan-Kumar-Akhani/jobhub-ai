import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  deleteAdminJobApi,
  deleteAdminUserApi,
  getAdminJobsApi,
  getAdminStatsApi,
  getAdminUsersApi,
  updateAdminJobStatusApi,
} from "../api/admin.js";
import { formatSalaryRange } from "../api/jobs.js";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_BADGES = {
  admin: "border-amber-200 bg-amber-50 text-amber-800",
  employer: "border-indigo-200 bg-indigo-50 text-indigo-700",
  seeker: "border-sky-200 bg-sky-50 text-sky-700",
};

function AdminDashboard() {
  const { user: currentAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "users" | "jobs"
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  const [jobStatusFilter, setJobStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null); // { type: 'user'|'job', item }

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, usersRes, jobsRes] = await Promise.all([
        getAdminStatsApi(),
        getAdminUsersApi({ search: userSearch, role: userRoleFilter }),
        getAdminJobsApi({ search: jobSearch, status: jobStatusFilter }),
      ]);
      setStats(statsRes.stats);
      setUsers(usersRes.users || []);
      setJobs(jobsRes.jobs || []);
    } catch (err) {
      setError(err.message || "Could not load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [userSearch, userRoleFilter, jobSearch, jobStatusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleToggleJobStatus(job) {
    const nextStatus = job.status === "open" ? "closed" : "open";
    setBusyId(`job-${job.id}`);
    setError("");
    setFeedback("");
    try {
      await updateAdminJobStatusApi(job.id, nextStatus);
      setFeedback(`Job "${job.title}" marked as ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setError(err.message || "Could not update job status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmTarget) return;
    const { type, item } = confirmTarget;
    setBusyId(`${type}-${item.id}`);
    setError("");
    setFeedback("");
    try {
      if (type === "user") {
        await deleteAdminUserApi(item.id);
        setFeedback(`Deleted user "${item.email}".`);
      } else {
        await deleteAdminJobApi(item.id);
        setFeedback(`Deleted job "${item.title}".`);
      }
      setConfirmTarget(null);
      await loadAll();
    } catch (err) {
      setError(err.message || `Could not delete ${type}.`);
      setConfirmTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  const statCards = stats
    ? [
        { label: "Total Users", value: stats.users.total, accent: "text-slate-900" },
        { label: "Employers", value: stats.users.employers, accent: "text-indigo-700" },
        { label: "Job Seekers", value: stats.users.seekers, accent: "text-sky-700" },
        { label: "Total Jobs", value: stats.jobs.total, accent: "text-slate-900" },
        { label: "Open Jobs", value: stats.jobs.open, accent: "text-emerald-700" },
        {
          label: "Total Applications",
          value: stats.applications.total,
          accent: "text-indigo-700",
        },
      ]
    : [];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong>{currentAdmin?.name}</strong> ({currentAdmin?.email})
          </p>
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* Summary Cards */}
      {stats && (
        <section className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className={`mt-1 text-2xl font-bold ${card.accent}`}>{card.value}</p>
            </div>
          ))}
        </section>
      )}

      {feedback && (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "overview", label: "Overview" },
          { id: "users", label: `Manage Users (${stats?.users.total ?? users.length})` },
          { id: "jobs", label: `Manage Jobs (${stats?.jobs.total ?? jobs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && !stats ? (
        <div className="mt-6 flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm font-medium text-slate-600">
          <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          Loading platform metrics...
        </div>
      ) : activeTab === "overview" ? (
        <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Application Status Breakdown
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Live totals across all submitted job applications.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {[
                { label: "Pending", value: stats?.applications.pending ?? 0, cls: "bg-amber-50 border-amber-200 text-amber-800" },
                { label: "Reviewed", value: stats?.applications.reviewed ?? 0, cls: "bg-sky-50 border-sky-200 text-sky-700" },
                { label: "Accepted", value: stats?.applications.accepted ?? 0, cls: "bg-emerald-50 border-emerald-200 text-emerald-700" },
                { label: "Rejected", value: stats?.applications.rejected ?? 0, cls: "bg-rose-50 border-rose-200 text-rose-700" },
              ].map((item) => (
                <div key={item.label} className={`rounded-xl border p-3.5 ${item.cls}`}>
                  <dt className="text-xs font-semibold uppercase tracking-wide">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-2xl font-bold">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Platform Breakdown</h2>
            <p className="mt-1 text-xs text-slate-500">
              User role distribution and job listing availability.
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <dt className="text-slate-600">Registered Admins</dt>
                <dd className="font-bold text-slate-900">{stats?.users.admins ?? 0}</dd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <dt className="text-slate-600">Registered Employers</dt>
                <dd className="font-bold text-slate-900">{stats?.users.employers ?? 0}</dd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <dt className="text-slate-600">Registered Job Seekers</dt>
                <dd className="font-bold text-slate-900">{stats?.users.seekers ?? 0}</dd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <dt className="text-slate-600">Open vs Closed Jobs</dt>
                <dd className="font-bold text-slate-900">
                  {stats?.jobs.open ?? 0} open / {stats?.jobs.closed ?? 0} closed
                </dd>
              </div>
            </dl>
          </div>
        </section>
      ) : activeTab === "users" ? (
        <section className="mt-6 space-y-4">
          <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search name, email, or company..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              aria-label="Filter users by role"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Roles</option>
              <option value="seeker">Seekers</option>
              <option value="employer">Employers</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          {users.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 shadow-sm">
              No users match your search or filter.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Activity</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelf = u.id === currentAdmin?.id;
                    const badgeCls =
                      ROLE_BADGES[u.role] || "border-slate-200 bg-slate-50 text-slate-700";
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {u.name} {isSelf && <span className="text-xs text-slate-400">(You)</span>}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                          {u.company_name && (
                            <p className="text-xs text-slate-500">{u.company_name}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeCls}`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {u.role === "employer"
                            ? `${u.jobs_count} ${u.jobs_count === 1 ? "job" : "jobs"}`
                            : u.role === "seeker"
                            ? `${u.applications_count} ${
                                u.applications_count === 1 ? "application" : "applications"
                              }`
                            : "Platform admin"}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={isSelf || busyId === `user-${u.id}`}
                            onClick={() => setConfirmTarget({ type: "user", item: u })}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="mt-6 space-y-4">
          <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <input
              type="text"
              value={jobSearch}
              onChange={(e) => setJobSearch(e.target.value)}
              placeholder="Search title, company, location, or employer..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <select
              value={jobStatusFilter}
              onChange={(e) => setJobStatusFilter(e.target.value)}
              aria-label="Filter jobs by status"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {jobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 shadow-sm">
              No jobs match your search or filter.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Job</th>
                    <th className="px-4 py-3">Employer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Applicants</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{job.title}</p>
                        <p className="text-xs text-slate-500">
                          {job.company} · {job.location} · {job.job_type}
                        </p>
                        <p className="text-xs text-slate-400">
                          {formatSalaryRange(job.salary_min, job.salary_max)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p className="font-medium text-slate-800">{job.employer_name}</p>
                        <p className="text-slate-500">{job.employer_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            job.status === "open"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {job.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        <Link
                          to={`/employer/jobs/${job.id}/applicants`}
                          className="text-indigo-600 hover:underline"
                        >
                          {job.application_count} view
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === `job-${job.id}`}
                            onClick={() => handleToggleJobStatus(job)}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            {job.status === "open" ? "Close" : "Reopen"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === `job-${job.id}`}
                            onClick={() => setConfirmTarget({ type: "job", item: job })}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Confirmation Modal */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="admin-confirm-title" className="text-lg font-bold text-slate-900">
              Delete {confirmTarget.type === "user" ? "User Account" : "Job Listing"}?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {confirmTarget.type === "user" ? (
                <>
                  Permanently delete{" "}
                  <strong className="text-slate-900">{confirmTarget.item.email}</strong>?
                  Any jobs or applications linked to this account will also be removed.
                </>
              ) : (
                <>
                  Permanently delete{" "}
                  <strong className="text-slate-900">
                    &quot;{confirmTarget.item.title}&quot;
                  </strong>
                  ? All applications for this listing will also be removed.
                </>
              )}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={Boolean(busyId)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={Boolean(busyId)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {busyId ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminDashboard;

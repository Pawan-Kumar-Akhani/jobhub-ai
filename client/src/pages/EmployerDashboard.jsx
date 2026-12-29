import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  createJobApi,
  deleteJobApi,
  formatSalaryRange,
  getMyJobsApi,
  updateJobApi,
} from "../api/jobs.js";
import { useAuth } from "../context/AuthContext.jsx";
import JobFormModal from "../components/jobs/JobFormModal.jsx";

function EmployerDashboard() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Post / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editingJob, setEditingJob] = useState(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal state
  const [jobToDelete, setJobToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyJobsApi();
      setJobs(data.jobs || []);
    } catch (err) {
      setError(err.message || "Could not load your job listings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const stats = useMemo(() => {
    const open = jobs.filter((j) => j.status === "open").length;
    const closed = jobs.filter((j) => j.status === "closed").length;
    const applications = jobs.reduce(
      (sum, j) => sum + (Number(j.application_count) || 0),
      0
    );
    return { total: jobs.length, open, closed, applications };
  }, [jobs]);

  const visibleJobs = useMemo(() => {
    if (!statusFilter) return jobs;
    return jobs.filter((j) => j.status === statusFilter);
  }, [jobs, statusFilter]);

  function openCreateModal() {
    setFeedback("");
    setModalMode("create");
    setEditingJob(null);
    setModalOpen(true);
  }

  function openEditModal(job) {
    setFeedback("");
    setModalMode("edit");
    setEditingJob(job);
    setModalOpen(true);
  }

  async function handleFormSubmit(payload) {
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      if (modalMode === "edit" && editingJob) {
        const res = await updateJobApi(editingJob.id, payload);
        setJobs((prev) =>
          prev.map((j) =>
            j.id === editingJob.id
              ? { ...res.job, application_count: j.application_count }
              : j
          )
        );
        setFeedback(`Updated "${res.job.title}".`);
      } else {
        const res = await createJobApi(payload);
        setJobs((prev) => [{ ...res.job, application_count: 0 }, ...prev]);
        setFeedback(`Posted "${res.job.title}".`);
      }
      setModalOpen(false);
      setEditingJob(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(job) {
    const nextStatus = job.status === "open" ? "closed" : "open";
    setTogglingId(job.id);
    setError("");
    setFeedback("");
    try {
      const res = await updateJobApi(job.id, { status: nextStatus });
      setJobs((prev) =>
        prev.map((j) =>
          j.id === job.id
            ? { ...res.job, application_count: j.application_count }
            : j
        )
      );
      setFeedback(`Marked "${res.job.title}" as ${nextStatus}.`);
    } catch (err) {
      setError(err.message || "Could not update job status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!jobToDelete) return;
    setDeleting(true);
    setError("");
    setFeedback("");
    try {
      await deleteJobApi(jobToDelete.id);
      setJobs((prev) => prev.filter((j) => j.id !== jobToDelete.id));
      setFeedback(`Deleted "${jobToDelete.title}".`);
      setJobToDelete(null);
    } catch (err) {
      setError(err.message || "Could not delete job listing.");
      setJobToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Employer Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage Job Listings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong>{user?.name}</strong>
            {user?.company_name ? ` · ${user.company_name}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={loadJobs}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            + Post Job
          </button>
        </div>
      </div>

      {/* Real Database Summary Stats */}
      <section className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Jobs", value: stats.total },
          { label: "Open Listings", value: stats.open },
          { label: "Closed Listings", value: stats.closed },
          { label: "Applications", value: stats.applications },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </section>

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

      {/* Status Filter Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {[
          { value: "", label: `All (${stats.total})` },
          { value: "open", label: `Open (${stats.open})` },
          { value: "closed", label: `Closed (${stats.closed})` },
        ].map((tab) => (
          <button
            key={tab.value || "all"}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === tab.value
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Job Listings */}
      <section className="mt-4">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-medium text-slate-600">
            <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            Loading your jobs...
          </div>
        ) : visibleJobs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              {jobs.length === 0 ? "No jobs posted yet" : "No jobs match this filter"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {jobs.length === 0
                ? "Post your first job listing to start reaching candidates."
                : "Try switching to a different status tab."}
            </p>
            {jobs.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                + Post Your First Job
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleJobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {job.title}
                    </h2>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${
                        job.status === "open"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-100 text-slate-600"
                      }`}
                    >
                      {job.status}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                      {job.job_type}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {job.company} · {job.location}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{formatSalaryRange(job.salary_min, job.salary_max)}</span>
                    <span>
                      {job.application_count || 0}{" "}
                      {Number(job.application_count) === 1
                        ? "application"
                        : "applications"}
                    </span>
                    <span>
                      Posted{" "}
                      {job.created_at
                        ? new Date(job.created_at).toLocaleDateString()
                        : "—"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/employer/jobs/${job.id}/applicants`}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    Applicants ({job.application_count || 0})
                  </Link>
                  <Link
                    to={`/jobs/${job.id}`}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    View
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditModal(job)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === job.id}
                    onClick={() => handleToggleStatus(job)}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {togglingId === job.id
                      ? "..."
                      : job.status === "open"
                      ? "Close"
                      : "Reopen"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setJobToDelete(job)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Post / Edit Modal */}
      <JobFormModal
        isOpen={modalOpen}
        mode={modalMode}
        initialJob={editingJob}
        defaultCompany={user?.company_name || ""}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setEditingJob(null);
          }
        }}
        onSubmit={handleFormSubmit}
        submitting={saving}
      />

      {/* Delete Confirmation Modal */}
      {jobToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-job-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="delete-job-title"
              className="text-lg font-bold text-slate-900"
            >
              Delete Job Listing?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to permanently delete{" "}
              <strong className="text-slate-900">&quot;{jobToDelete.title}&quot;</strong>?
              This action cannot be undone and will also remove any applications for this
              job.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setJobToDelete(null)}
                disabled={deleting}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default EmployerDashboard;

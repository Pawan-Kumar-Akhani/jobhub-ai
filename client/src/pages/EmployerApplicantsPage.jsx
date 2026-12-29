import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_STYLES,
  getJobApplicationsApi,
  updateApplicationStatusApi,
} from "../api/applications.js";
import { getDashboardPath, useAuth } from "../context/AuthContext.jsx";

function EmployerApplicantsPage() {
  const { jobId } = useParams();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const loadApplicants = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getJobApplicationsApi(jobId);
      setJob(data.job);
      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message || "Could not load applicants for this job.");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    loadApplicants();
  }, [loadApplicants]);

  const counts = useMemo(() => {
    return applications.reduce(
      (acc, app) => {
        acc.total += 1;
        if (acc[app.status] !== undefined) acc[app.status] += 1;
        return acc;
      },
      { total: 0, pending: 0, reviewed: 0, accepted: 0, rejected: 0 }
    );
  }, [applications]);

  async function handleStatusChange(applicationId, nextStatus) {
    setUpdatingId(applicationId);
    setFeedback("");
    setError("");

    try {
      const res = await updateApplicationStatusApi(applicationId, nextStatus);
      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId ? { ...app, status: res.application.status } : app
        )
      );
      setFeedback(`Updated application #${applicationId} status to "${res.application.status}".`);
    } catch (err) {
      setError(err.message || "Could not update application status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to={getDashboardPath(user?.role)}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
      >
        ← Back to Dashboard
      </Link>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm font-medium text-slate-600">
          <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          Loading applicants...
        </div>
      ) : error && !job ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
            Access Unavailable
          </p>
          <h1 className="mt-2 text-xl font-bold text-slate-900">{error}</h1>
          <Link
            to={getDashboardPath(user?.role)}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Applicants Review
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {job?.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {job?.company} · {job?.location} · {job?.job_type}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={loadApplicants}
                disabled={loading}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Refresh
              </button>
              <Link
                to={`/jobs/${jobId}`}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
              >
                View Listing
              </Link>
            </div>
          </div>

          {/* Summary counts */}
          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: "Total", value: counts.total },
              { label: "Pending", value: counts.pending },
              { label: "Reviewed", value: counts.reviewed },
              { label: "Accepted", value: counts.accepted },
              { label: "Rejected", value: counts.rejected },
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

          <section className="mt-6">
            {applications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                  No applicants yet
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Applications submitted for this job listing will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => {
                  const badgeClass =
                    APPLICATION_STATUS_STYLES[app.status] ||
                    "border-slate-200 bg-slate-100 text-slate-700";
                  const isUpdating = updatingId === app.id;

                  return (
                    <article
                      key={app.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold text-slate-900">
                              {app.seeker_name}
                            </h2>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm text-slate-600">
                            {app.seeker_email}
                            {app.seeker_headline ? ` · ${app.seeker_headline}` : ""}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Applied on{" "}
                            {app.created_at
                              ? new Date(app.created_at).toLocaleDateString()
                              : "—"}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <label
                            htmlFor={`status-${app.id}`}
                            className="text-xs font-semibold text-slate-500"
                          >
                            Status
                          </label>
                          <select
                            id={`status-${app.id}`}
                            value={app.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              handleStatusChange(app.id, e.target.value)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium capitalize text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 cursor-pointer"
                          >
                            {APPLICATION_STATUSES.map((statusOption) => (
                              <option
                                key={statusOption}
                                value={statusOption}
                                className="capitalize"
                              >
                                {statusOption}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {app.cover_letter && (
                        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700">
                          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Cover Letter
                          </p>
                          <p className="whitespace-pre-line">{app.cover_letter}</p>
                        </div>
                      )}

                      {app.resume_url && (
                        <div className="mt-4">
                          <a
                            href={app.resume_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                          >
                            Open Resume Link ↗
                          </a>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default EmployerApplicantsPage;

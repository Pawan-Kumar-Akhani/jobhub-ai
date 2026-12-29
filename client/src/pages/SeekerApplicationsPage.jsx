import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  APPLICATION_STATUS_STYLES,
  getMyApplicationsApi,
} from "../api/applications.js";
import { formatSalaryRange } from "../api/jobs.js";

function SeekerApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyApplicationsApi();
      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message || "Could not load your applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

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

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Job Seeker Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track the real-time status of jobs you have applied to.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={loadApplications}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Refresh
          </button>
          <Link
            to="/jobs"
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Browse Jobs
          </Link>
        </div>
      </div>

      {/* Real status counts */}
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

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <section className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-medium text-slate-600">
            <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            Loading your applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              No applications yet
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore open positions and apply to start tracking your progress here.
            </p>
            <Link
              to="/jobs"
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Browse Open Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => {
              const badgeClass =
                APPLICATION_STATUS_STYLES[app.status] ||
                "border-slate-200 bg-slate-100 text-slate-700";
              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900">
                          {app.job_status === "open" ? (
                            <Link
                              to={`/jobs/${app.job_id}`}
                              className="hover:text-indigo-600 transition-colors"
                            >
                              {app.job_title}
                            </Link>
                          ) : (
                            app.job_title
                          )}
                        </h2>
                        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {app.job_type}
                        </span>
                        {app.job_status === "closed" && (
                          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            Job Closed
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-600">
                        {app.company} · {app.location}
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${badgeClass}`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">
                      {formatSalaryRange(app.salary_min, app.salary_max)}
                    </span>
                    <span>
                      Applied on{" "}
                      {app.created_at
                        ? new Date(app.created_at).toLocaleDateString()
                        : "—"}
                    </span>
                  </div>

                  {app.cover_letter && (
                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm text-slate-700">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Your Cover Letter
                      </p>
                      <p className="whitespace-pre-line">{app.cover_letter}</p>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
                    {app.job_status === "open" && (
                      <Link
                        to={`/jobs/${app.job_id}`}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        View Job Listing →
                      </Link>
                    )}
                    {app.resume_url && (
                      <a
                        href={app.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-slate-700 underline hover:text-indigo-600"
                      >
                        View Submitted Resume Link
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default SeekerApplicationsPage;

import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { formatSalaryRange, getJobByIdApi } from "../api/jobs.js";
import {
  APPLICATION_STATUS_STYLES,
  createApplicationApi,
  getMyApplicationsApi,
} from "../api/applications.js";
import { useAuth } from "../context/AuthContext.jsx";
import ApplyJobModal from "../components/applications/ApplyJobModal.jsx";

function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Seeker application state
  const [existingApplication, setExistingApplication] = useState(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applySuccess, setApplySuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchJob() {
      setLoading(true);
      setError("");
      try {
        const data = await getJobByIdApi(id);
        if (isMounted) {
          setJob(data.job);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Could not load job details.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchJob();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Check if the logged-in seeker has already applied to this job
  useEffect(() => {
    let isMounted = true;

    async function checkExistingApplication() {
      if (!isAuthenticated || user?.role !== "seeker") {
        if (isMounted) setExistingApplication(null);
        return;
      }

      try {
        const data = await getMyApplicationsApi();
        const match = (data.applications || []).find(
          (app) => Number(app.job_id) === Number(id)
        );
        if (isMounted) {
          setExistingApplication(match || null);
        }
      } catch {
        // Non-blocking: backend still strictly enforces duplicates on POST
      }
    }

    checkExistingApplication();

    return () => {
      isMounted = false;
    };
  }, [id, isAuthenticated, user?.role]);

  function handleApplyClick() {
    setApplySuccess("");
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setApplyModalOpen(true);
  }

  async function handleApplySubmit(payload) {
    setSubmitting(true);
    try {
      const res = await createApplicationApi(payload);
      setExistingApplication(res.application);
      setApplyModalOpen(false);
      setApplySuccess("Your application has been submitted successfully!");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm font-medium text-slate-600">
          <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          Loading job details...
        </div>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
            Job Unavailable
          </p>
          <h1 className="mt-2 text-xl font-bold text-slate-900">
            {error || "Job not found."}
          </h1>
          <Link
            to="/jobs"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Back to Jobs
          </Link>
        </div>
      </main>
    );
  }

  const isOwner =
    isAuthenticated && user?.role === "employer" && user.id === job.employer_id;
  const isAdmin = isAuthenticated && user?.role === "admin";
  const isSeeker = isAuthenticated && user?.role === "seeker";

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        to="/jobs"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
      >
        ← Back to Jobs
      </Link>

      {applySuccess && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {applySuccess}{" "}
          <Link
            to="/seeker/applications"
            className="font-semibold underline hover:text-emerald-900"
          >
            View My Applications
          </Link>
        </div>
      )}

      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <header className="border-b border-slate-100 pb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {job.job_type}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    job.status === "open"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {job.status}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {job.title}
              </h1>
              <p className="mt-1 text-base font-medium text-slate-600">
                {job.company} · {job.location}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(isOwner || isAdmin) && (
                <Link
                  to={`/employer/jobs/${job.id}/applicants`}
                  className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  View Applicants
                </Link>
              )}
              {isOwner && (
                <Link
                  to="/employer/dashboard"
                  className="inline-flex items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  Manage in Dashboard
                </Link>
              )}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Salary Range</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {formatSalaryRange(job.salary_min, job.salary_max)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Category</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {job.category || "General"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Posted By</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {job.employer_name || job.company}
              </dd>
            </div>
          </dl>
        </header>

        <section className="mt-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Job Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {job.description}
            </p>
          </div>

          {job.requirements && (
            <div>
              <h2 className="text-base font-bold text-slate-900">Requirements</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {job.requirements}
              </p>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
            <span>
              Posted on{" "}
              {job.created_at
                ? new Date(job.created_at).toLocaleDateString()
                : "—"}
            </span>
            {job.updated_at && (
              <span>
                Last updated on {new Date(job.updated_at).toLocaleDateString()}
              </span>
            )}
          </div>
        </section>

        <footer className="mt-6 border-t border-slate-100 pt-5">
          {job.status !== "open" ? (
            <p className="text-sm font-medium text-slate-500">
              This listing is closed and is no longer accepting applications.
            </p>
          ) : !isAuthenticated ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Sign in with a job seeker account to apply for this position.
              </p>
              <button
                type="button"
                onClick={handleApplyClick}
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Apply Now
              </button>
            </div>
          ) : isSeeker ? (
            existingApplication ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                  <span className="font-semibold">You have already applied</span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      APPLICATION_STATUS_STYLES[existingApplication.status] ||
                      "border-slate-200 bg-slate-100 text-slate-700"
                    }`}
                  >
                    {existingApplication.status}
                  </span>
                </div>
                <Link
                  to="/seeker/applications"
                  className="inline-flex items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  View My Applications
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  Ready to take the next step? Submit your application now.
                </p>
                <button
                  type="button"
                  onClick={handleApplyClick}
                  className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  Apply Now
                </button>
              </div>
            )
          ) : null}
        </footer>
      </article>

      <ApplyJobModal
        isOpen={applyModalOpen}
        job={job}
        onClose={() => {
          if (!submitting) setApplyModalOpen(false);
        }}
        onSubmit={handleApplySubmit}
        submitting={submitting}
      />
    </main>
  );
}

export default JobDetailPage;

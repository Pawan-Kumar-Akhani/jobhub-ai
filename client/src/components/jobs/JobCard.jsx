import { Link } from "react-router-dom";
import { formatSalaryRange } from "../../api/jobs.js";

const TYPE_STYLES = {
  "Full-time": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Part-time": "bg-sky-50 text-sky-700 border-sky-200",
  Remote: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Internship: "bg-amber-50 text-amber-800 border-amber-200",
  Contract: "bg-purple-50 text-purple-700 border-purple-200",
};

function JobCard({ job }) {
  const typeClass =
    TYPE_STYLES[job.job_type] || "bg-slate-50 text-slate-700 border-slate-200";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              <Link
                to={`/jobs/${job.id}`}
                className="hover:text-indigo-600 transition-colors"
              >
                {job.title}
              </Link>
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600">
              {job.company} · {job.location}
            </p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeClass}`}
          >
            {job.job_type}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600 leading-relaxed">
          {job.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">
            {formatSalaryRange(job.salary_min, job.salary_max)}
          </span>
          {job.category && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
              {job.category}
            </span>
          )}
          <span>
            Posted{" "}
            {job.created_at
              ? new Date(job.created_at).toLocaleDateString()
              : "recently"}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-4">
        <Link
          to={`/jobs/${job.id}`}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

export default JobCard;

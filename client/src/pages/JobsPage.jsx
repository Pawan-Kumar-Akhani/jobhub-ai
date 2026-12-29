import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getJobsApi, JOB_TYPES } from "../api/jobs.js";
import JobCard from "../components/jobs/JobCard.jsx";

const PAGE_LIMIT = 6;

function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeSearch = searchParams.get("search") || "";
  const activeLocation = searchParams.get("location") || "";
  const activeJobType = searchParams.get("job_type") || "";
  const activePage = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchInput, setSearchInput] = useState(activeSearch);
  const [locationInput, setLocationInput] = useState(activeLocation);
  const [jobTypeInput, setJobTypeInput] = useState(activeJobType);

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearchInput(activeSearch);
    setLocationInput(activeLocation);
    setJobTypeInput(activeJobType);
  }, [activeSearch, activeLocation, activeJobType]);

  useEffect(() => {
    let isMounted = true;

    async function fetchJobs() {
      setLoading(true);
      setError("");
      try {
        const data = await getJobsApi({
          search: activeSearch,
          location: activeLocation,
          job_type: activeJobType,
          page: activePage,
          limit: PAGE_LIMIT,
        });
        if (isMounted) {
          setJobs(data.jobs || []);
          setPagination(
            data.pagination || {
              total: 0,
              page: activePage,
              limit: PAGE_LIMIT,
              totalPages: 1,
            }
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Could not load job listings.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchJobs();

    return () => {
      isMounted = false;
    };
  }, [activeSearch, activeLocation, activeJobType, activePage]);

  function applyFilters(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    if (searchInput.trim()) next.set("search", searchInput.trim());
    if (locationInput.trim()) next.set("location", locationInput.trim());
    if (jobTypeInput) next.set("job_type", jobTypeInput);
    next.set("page", "1");
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchInput("");
    setLocationInput("");
    setJobTypeInput("");
    setSearchParams({});
  }

  function goToPage(pageNumber) {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(pageNumber));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const hasActiveFilters = Boolean(activeSearch || activeLocation || activeJobType);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Open Opportunities
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Browse Jobs
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Explore live open positions powered by JobHub &amp; Neon PostgreSQL.
        </p>
      </div>

      {/* Search & Filters */}
      <form
        onSubmit={applyFilters}
        className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <label htmlFor="jobs-search" className="sr-only">
            Keyword search
          </label>
          <input
            id="jobs-search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Keyword (title, company, skill...)"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="jobs-location" className="sr-only">
            Location
          </label>
          <input
            id="jobs-location"
            type="text"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder="Location (e.g. Karachi)"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="jobs-type" className="sr-only">
            Job type
          </label>
          <select
            id="jobs-type"
            value={jobTypeInput}
            onChange={(e) => setJobTypeInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Types</option>
            {JOB_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            Search
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Result Summary */}
      {!loading && !error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>
            Showing <strong className="text-slate-900">{jobs.length}</strong> of{" "}
            <strong className="text-slate-900">{pagination.total}</strong> open{" "}
            {pagination.total === 1 ? "job" : "jobs"}
          </span>
          {pagination.totalPages > 1 && (
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
          )}
        </div>
      )}

      {/* States */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm font-medium text-slate-600">
          <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          Loading open jobs...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700"
        >
          {error}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">No jobs found</h2>
          <p className="mt-1 text-sm text-slate-600">
            {hasActiveFilters
              ? "Try adjusting your search keywords, location, or job type filter."
              : "There are currently no open job listings. Check back soon!"}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => goToPage(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm font-medium text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default JobsPage;

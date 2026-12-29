import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { checkApiHealth } from "../api/client.js";
import { getJobsApi } from "../api/jobs.js";
import { getDashboardPath, useAuth } from "../context/AuthContext.jsx";
import JobCard from "../components/jobs/JobCard.jsx";
import { openAIChat } from "../components/chat/AIChatWidget.jsx";

function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchLocation, setSearchLocation] = useState("");

  const [apiStatus, setApiStatus] = useState("checking"); // "checking" | "online" | "offline"
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [totalOpenJobs, setTotalOpenJobs] = useState(0);
  const [jobsLoading, setJobsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      try {
        await checkApiHealth();
        if (active) setApiStatus("online");
      } catch {
        if (active) setApiStatus("offline");
      }

      try {
        const data = await getJobsApi({ page: 1, limit: 4 });
        if (active) {
          setFeaturedJobs(data.jobs || []);
          setTotalOpenJobs(data.pagination?.total || 0);
        }
      } catch {
        if (active) {
          setFeaturedJobs([]);
          setTotalOpenJobs(0);
        }
      } finally {
        if (active) setJobsLoading(false);
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchKeyword.trim()) params.set("search", searchKeyword.trim());
    if (searchLocation.trim()) params.set("location", searchLocation.trim());
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : "/jobs");
  }

  return (
    <main>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === "online"
                    ? "bg-emerald-500"
                    : apiStatus === "offline"
                    ? "bg-rose-500"
                    : "bg-amber-500 animate-pulse"
                }`}
              />
              {apiStatus === "online"
                ? `Live · ${totalOpenJobs} open ${totalOpenJobs === 1 ? "job" : "jobs"} available`
                : apiStatus === "offline"
                ? "API Offline — start backend server"
                : "Connecting to JobHub API..."}
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Find Your Next Opportunity with{" "}
              <span className="text-indigo-600">JobHub AI</span>
            </h1>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Connect with top employers, track every application in real time, and get
              instant CV and interview advice from our built-in AI career assistant.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto mt-8 grid max-w-2xl grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-md sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <label htmlFor="home-search" className="sr-only">
                  Job title or keyword
                </label>
                <input
                  id="home-search"
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Title, skill, or company..."
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="home-location" className="sr-only">
                  Location
                </label>
                <input
                  id="home-location"
                  type="text"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  placeholder="City or Remote"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <button
                type="submit"
                className="sm:col-span-3 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Search Jobs
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/jobs"
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Browse All Jobs
              </Link>
              <button
                type="button"
                onClick={openAIChat}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                Ask AI Career Assistant
              </button>
              {isAuthenticated && user ? (
                <Link
                  to={getDashboardPath(user.role)}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Create Free Account
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Latest Live Jobs */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Latest Opportunities
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Recent Open Positions
            </h2>
          </div>
          <Link
            to="/jobs"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all jobs →
          </Link>
        </div>

        {jobsLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-sm font-medium text-slate-600">
            <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            Loading latest jobs...
          </div>
        ) : featuredJobs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-xs">
            {apiStatus === "offline"
              ? "Start the backend server to load live jobs from Neon PostgreSQL."
              : "No open jobs are currently listed. Check back soon or post a job as an employer."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {featuredJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>

      {/* Platform Highlights */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: "For Job Seekers",
              description:
                "Search and filter open jobs, apply with a cover letter and CV link, and track your status from pending to accepted.",
              action: (
                <Link
                  to={isAuthenticated && user?.role === "seeker" ? "/seeker/applications" : "/jobs"}
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Explore roles →
                </Link>
              ),
            },
            {
              title: "For Employers",
              description:
                "Post new jobs, edit or close listings anytime, review applicants securely, and update hiring statuses in one dashboard.",
              action: (
                <Link
                  to={
                    isAuthenticated && user?.role === "employer"
                      ? "/employer/dashboard"
                      : "/register"
                  }
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Start hiring →
                </Link>
              ),
            },
            {
              title: "AI Career Assistant",
              description:
                "Powered by OpenRouter (gpt-4o-mini). Get tailored tips on CVs, interviews, cover letters, and navigating JobHub.",
              action: (
                <button
                  type="button"
                  onClick={openAIChat}
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Open chat →
                </button>
              ),
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <h3 className="text-base font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
              <div className="mt-4">{feature.action}</div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default HomePage;

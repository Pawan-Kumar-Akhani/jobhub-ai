import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMyApplicationsApi } from "../api/applications.js";
import { useAuth } from "../context/AuthContext.jsx";
import { openAIChat } from "../components/chat/AIChatWidget.jsx";

const ROLE_META = {
  seeker: {
    eyebrow: "Job Seeker Workspace",
    title: "Seeker Dashboard",
    description:
      "Track your submitted job applications, discover new openings, and get instant CV or interview tips from JobHub AI.",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  employer: {
    eyebrow: "Employer Workspace",
    title: "Employer Dashboard",
    description: "Manage your job listings and review applicants.",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  admin: {
    eyebrow: "Administration",
    title: "Admin Dashboard",
    description: "Oversee platform users, jobs, and applications.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
};

function DashboardPage({ role }) {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(role === "seeker");

  const meta = ROLE_META[role] || ROLE_META.seeker;

  useEffect(() => {
    if (role !== "seeker") return;
    let active = true;

    getMyApplicationsApi()
      .then((data) => {
        if (active) setApplications(data.applications || []);
      })
      .catch(() => {
        if (active) setApplications([]);
      })
      .finally(() => {
        if (active) setAppsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  const appCounts = useMemo(() => {
    return applications.reduce(
      (acc, app) => {
        acc.total += 1;
        if (acc[app.status] !== undefined) acc[app.status] += 1;
        return acc;
      },
      { total: 0, pending: 0, reviewed: 0, accepted: 0, rejected: 0 }
    );
  }, [applications]);

  async function handleRefreshProfile() {
    setRefreshing(true);
    setFeedback("");
    setError("");

    try {
      await refreshUser();
      setFeedback("Profile refreshed successfully.");
    } catch (err) {
      setError(err.message || "Could not refresh profile.");
    } finally {
      setRefreshing(false);
    }
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {meta.eyebrow}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Welcome, {user?.name || "User"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">{meta.description}</p>
          </div>

          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${meta.badgeClass}`}
          >
            {user?.role}
          </span>
        </div>

        {role === "seeker" && (
          <section className="mt-6">
            <h2 className="text-sm font-semibold text-slate-900">
              Application Summary
            </h2>
            {appsLoading ? (
              <p className="mt-2 text-xs text-slate-500">Loading summary...</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Total Applied", value: appCounts.total },
                  { label: "Pending", value: appCounts.pending },
                  { label: "Reviewed", value: appCounts.reviewed },
                  { label: "Accepted", value: appCounts.accepted },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
                  </div>
                ))}
              </div>
            )}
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

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-slate-900">
            Account Details
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Full Name</dt>
              <dd className="mt-1 font-medium text-slate-900">{user?.name || "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="mt-1 font-medium text-slate-900">{user?.email || "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Role</dt>
              <dd className="mt-1 font-medium capitalize text-slate-900">
                {user?.role || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Member Since</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
              </dd>
            </div>
            {user?.company_name && (
              <div>
                <dt className="text-slate-500">Company</dt>
                <dd className="mt-1 font-medium text-slate-900">{user.company_name}</dd>
              </div>
            )}
            {user?.headline && (
              <div>
                <dt className="text-slate-500">Headline</dt>
                <dd className="mt-1 font-medium text-slate-900">{user.headline}</dd>
              </div>
            )}
          </dl>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          {role === "seeker" && (
            <>
              <Link
                to="/seeker/applications"
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                My Applications
              </Link>
              <Link
                to="/jobs"
                className="inline-flex items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
              >
                Browse Jobs
              </Link>
              <button
                type="button"
                onClick={openAIChat}
                className="inline-flex items-center justify-center rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                Ask AI Assistant
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleRefreshProfile}
            disabled={refreshing}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
          >
            {refreshing ? "Refreshing..." : "Refresh Profile"}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Log Out
          </button>
        </div>
      </div>
    </main>
  );
}

export default DashboardPage;

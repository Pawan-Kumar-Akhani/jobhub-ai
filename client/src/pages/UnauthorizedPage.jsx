import { Link } from "react-router-dom";
import { getDashboardPath, useAuth } from "../context/AuthContext.jsx";

function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <main className="flex min-h-[calc(100vh-64px)] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
          403 · Access Denied
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          You don&apos;t have permission
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This page is restricted to a different account role.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {isAuthenticated && user ? (
            <Link
              to={getDashboardPath(user.role)}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Back to My Dashboard
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Log In
            </Link>
          )}
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default UnauthorizedPage;

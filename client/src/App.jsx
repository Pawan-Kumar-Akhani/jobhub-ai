import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/common/Navbar.jsx";
import AIChatWidget from "./components/chat/AIChatWidget.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import JobsPage from "./pages/JobsPage.jsx";
import JobDetailPage from "./pages/JobDetailPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import EmployerDashboard from "./pages/EmployerDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import SeekerApplicationsPage from "./pages/SeekerApplicationsPage.jsx";
import EmployerApplicantsPage from "./pages/EmployerApplicantsPage.jsx";
import UnauthorizedPage from "./pages/UnauthorizedPage.jsx";

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <div className="flex-1">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Role-protected dashboard routes */}
          <Route
            path="/seeker/dashboard"
            element={
              <ProtectedRoute allowedRoles={["seeker"]}>
                <DashboardPage role="seeker" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seeker/applications"
            element={
              <ProtectedRoute allowedRoles={["seeker"]}>
                <SeekerApplicationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/dashboard"
            element={
              <ProtectedRoute allowedRoles={["employer"]}>
                <EmployerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/jobs/:jobId/applicants"
            element={
              <ProtectedRoute allowedRoles={["employer", "admin"]}>
                <EmployerApplicantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-medium text-slate-700">
            JobHub – AI Powered Job Portal
          </p>
          <p className="mt-1">
            Built with React, Vite, Tailwind CSS, Node.js, Express, Neon PostgreSQL &amp; OpenRouter AI.
          </p>
        </div>
      </footer>

      <AIChatWidget />
    </div>
  );
}

export default App;

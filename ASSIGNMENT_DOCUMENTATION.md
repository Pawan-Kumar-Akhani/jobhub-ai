# JobHub – AI Powered Job Portal
## Saylani Vibe Engineering with AI Agent — MVP Assignment Documentation

---

## 1. Project Introduction

**JobHub – AI Powered Job Portal** is a full-stack web application designed to streamline recruitment by connecting **Job Seekers**, **Employers**, and **Platform Administrators** in a single, responsive portal enhanced with an integrated **AI Career Assistant**.

Built using React, Vite, Tailwind CSS, Node.js, Express.js, Neon PostgreSQL, JWT authentication, and the OpenRouter AI API (`openai/gpt-4o-mini`), JobHub delivers complete end-to-end hiring workflows backed by real relational database persistence.

---

## 2. Problem Statement

Traditional job boards often suffer from fragmented application tracking, poor role separation, lack of instant career guidance for junior applicants, and clunky administrative moderation. Job seekers struggle to tailor CVs and prepare for interviews while applying, and employers need a simple, secure workspace to post roles and manage candidates without unnecessary complexity.

---

## 3. Project Objectives

- Build a clean, responsive job portal supporting desktop, tablet, and mobile devices.
- Implement secure role-based authentication and authorization (`seeker`, `employer`, `admin`).
- Deliver full CRUD job management with public search, filtering, and pagination.
- Implement complete application workflows with duplicate prevention and status tracking.
- Provide a dedicated Admin Dashboard with live PostgreSQL analytics and moderation controls.
- Integrate a secure, server-proxied AI Career Assistant using OpenRouter (`openai/gpt-4o-mini`).
- Follow strong security practices (parameterized SQL, bcrypt hashing, JWT, CORS, no exposed secrets).
- Prepare the application for GitHub submission and free-tier cloud deployment (Vercel, Render, Neon).

---

## 4. Technology Stack

| Component | Technology | Purpose |
| --- | --- | --- |
| Frontend Framework | React 19 | Component-based SPA UI |
| Build Tool | Vite 6 | Fast dev server & optimized production bundling |
| Styling | Tailwind CSS v4 | Responsive utility-first design |
| Routing | React Router DOM v7 | Client-side navigation & protected routes |
| HTTP Client | Axios | Centralized API client with JWT interceptor |
| Backend Runtime | Node.js (v24) | JavaScript server runtime |
| Backend Framework | Express.js v5 | REST API routing & middleware |
| Database | Neon PostgreSQL | Serverless cloud PostgreSQL database |
| DB Driver | `pg` | Pooled PostgreSQL access with parameterized queries |
| Security & Auth | `bcryptjs`, `jsonwebtoken`, CORS | Password hashing, stateless JWT auth, origin control |
| AI Provider | OpenRouter API (`openai/gpt-4o-mini`) | Server-side AI career assistant completions |

---

## 5. Frontend Architecture

The frontend lives in `client/` and follows a modular, feature-oriented structure:

- **`src/api/`**: Centralized Axios instance (`client.js`) with automatic `Authorization: Bearer <token>` injection, 401 session cleanup, and normalized error handling. Dedicated modules for `auth.js`, `jobs.js`, `applications.js`, `admin.js`, and `chat.js`.
- **`src/context/AuthContext.jsx`**: Global authentication state, initial token verification via `GET /api/auth/me`, login, register, logout, and role-based dashboard routing (`getDashboardPath`).
- **`src/routes/ProtectedRoute.jsx`**: Guards private routes by checking session state and `allowedRoles`, redirecting unauthorized users to `/login` or `/unauthorized`.
- **`src/components/`**:
  - `common/Navbar.jsx`: Sticky responsive navbar with active route styling, mobile hamburger menu, role badge, and AI Assistant trigger.
  - `jobs/JobCard.jsx` & `jobs/JobFormModal.jsx`: Reusable job listing cards and validated post/edit modal.
  - `applications/ApplyJobModal.jsx`: Validated job application modal with cover letter character counter and resume URL validation.
  - `chat/AIChatWidget.jsx`: Floating AI Career Assistant widget with session history, quick prompts, loading indicator, setup notice when unconfigured, and error handling.
- **`src/pages/`**:
  - Public: `HomePage`, `JobsPage`, `JobDetailPage`, `LoginPage`, `RegisterPage`, `UnauthorizedPage`.
  - Seeker: `DashboardPage` (with live application summary), `SeekerApplicationsPage`.
  - Employer: `EmployerDashboard` (CRUD + quick Close/Reopen + stats), `EmployerApplicantsPage`.
  - Admin: `AdminDashboard` (live stats, status breakdown, Manage Users, Manage Jobs).

---

## 6. Backend Architecture

The backend lives in `server/src/` following a layered MVC-style architecture:

- **`config/`**: `env.js` (validates `JWT_SECRET`, parses multi-origin `CLIENT_URL`, loads OpenRouter config) and `db.js` (Neon PostgreSQL connection pool with SSL).
- **`middleware/`**:
  - `auth.js` (`requireAuth`): Verifies Bearer JWT signature/expiry and loads live user record (excluding `password_hash`).
  - `authorize.js` (`requireRole`): Enforces role-based access control.
  - `errorHandler.js`: Consistent JSON 404/error responses without leaking stack traces in production.
- **`controllers/` & `routes/`**:
  - `auth`: Register, login, logout, current user (`/api/auth`).
  - `job`: Public search/filter/pagination, job details, employer CRUD (`/api/jobs`).
  - `application`: Submit, duplicate prevention, seeker history, employer review, status validation (`/api/applications` & `/api/jobs/:jobId/applications`).
  - `admin`: Platform statistics, user management, job moderation (`/api/admin`).
  - `chat`: Configuration status & secure OpenRouter proxy with validation and per-IP rate limiting (`/api/chat`).
- **`app.js` & `server.js`**: Express setup with `x-powered-by` disabled, security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), multi-origin CORS, and `100kb` JSON body limit.

---

## 7. Database Structure

The application uses **Neon PostgreSQL** with three relational tables defined in `server/src/db/schema.sql`:

1. **`users`**
   - `id` (SERIAL PK), `name`, `email` (UNIQUE), `password_hash`, `role` (`CHECK` in `seeker`, `employer`, `admin`), `company_name`, `headline`, `bio`, `created_at`, `updated_at`.
2. **`jobs`**
   - `id` (SERIAL PK), `employer_id` (FK → `users.id ON DELETE CASCADE`), `title`, `company`, `location`, `job_type` (`Full-time`, `Part-time`, `Remote`, `Internship`, `Contract`), `category`, `salary_min`, `salary_max` (`CHECK salary_max >= salary_min`), `description`, `requirements`, `status` (`open`, `closed`), `created_at`, `updated_at`.
3. **`applications`**
   - `id` (SERIAL PK), `job_id` (FK → `jobs.id ON DELETE CASCADE`), `seeker_id` (FK → `users.id ON DELETE CASCADE`), `cover_letter`, `resume_url`, `status` (`pending`, `reviewed`, `accepted`, `rejected`), `created_at`, `UNIQUE(job_id, seeker_id)`.

**Indexes**: `idx_jobs_employer`, `idx_jobs_status`, `idx_jobs_location`, `idx_applications_seeker`, `idx_applications_job`.

---

## 8. Authentication and Authorization

- Passwords hashed with `bcryptjs` (10 salt rounds); `password_hash` is never returned in API responses.
- Public registration strictly allows only `seeker` and `employer` roles (`admin` returns `403`).
- JWT tokens contain only minimal claims (`sub`: user ID, `role`: user role) signed with a strong secret (≥ 32 chars).
- Protected API routes verify both JWT validity and current user existence in PostgreSQL.
- Role and ownership checks ensure:
  - Seekers can only submit and view their own applications.
  - Employers can only edit, close, delete, and review applicants for **their own** jobs.
  - Admins have exclusive access to `/api/admin/*`, with safeguards preventing self-deletion or deleting the last remaining admin.

---

## 9. Job Management

- **Public**: Browse open jobs with keyword search (title, company, description, category, requirements), location filter, job type filter, and pagination.
- **Details**: Full job detail view; closed jobs return `404` to non-owners/non-admins.
- **Employer**: Full CRUD via `EmployerDashboard` and `JobFormModal`, plus one-click Close/Reopen status toggle and confirmation modal before deletion.

---

## 10. Application Management

- **Apply**: Job seekers apply to open jobs with optional cover letter (max 3,000 chars) and validated `http://`/`https://` resume link.
- **Integrity**: Closed jobs reject new applications (`400`), and duplicate applications are blocked at both application logic (`409`) and database (`UNIQUE(job_id, seeker_id)`) levels.
- **Tracking**: Seekers track statuses (`pending`, `reviewed`, `accepted`, `rejected`) on `/seeker/applications`.
- **Review**: Employers and admins inspect applicant details, cover letters, and resume links, and update statuses with strict server-side validation.

---

## 11. AI Chatbot Integration

- **Provider & Model**: OpenRouter API (`https://openrouter.ai/api/v1/chat/completions`), model `openai/gpt-4o-mini`.
- **Security**: `OPENROUTER_API_KEY` is read strictly from `server/.env` on the backend and never sent to or bundled in the React frontend.
- **Validation & Safety**:
  - Rejects empty messages and messages over 2,000 characters.
  - Limits conversation history to the 12 most recent turns within a 12,000-character total budget.
  - Basic per-IP rate limiting (20 requests/minute).
  - Returns an honest `503` error if `OPENROUTER_API_KEY` is missing — **never fabricates fake AI replies**.
- **User Experience**: Accessible globally via the floating **AI Assistant** button, navbar link, and dashboard CTAs, with quick prompts, typing indicator, session history, Clear button, and error banners.

---

## 12. Testing Results

| Test Suite | Scope | Result |
| --- | --- | --- |
| Database Inspection | Neon PostgreSQL connectivity, tables, constraints, demo records | Connected; 3 users, 1 job, 1 application verified |
| Backend API Suite | 49 automated tests covering Health, Security Headers, Auth, Jobs CRUD & Ownership, Applications & Duplicates, Admin Auth & Stats, AI Chatbot Validation & Unconfigured `503` | **49 / 49 PASSED** (test records cleaned up; original DB preserved) |
| Frontend Production Build | `vite build` in `client/` | **PASSED** (`dist/` built cleanly in 4.61s) |
| Secret Scan | Scanned `client/src` and `client/dist/assets` for secrets | **PASSED** (0 secrets exposed; only setup text referencing env var name) |
| Live Browser QA & Responsive Check | Verified in headless browser (desktop & mobile) | *See final agent verification report* |
| Live OpenRouter Completion Test | Requires valid `OPENROUTER_API_KEY` in `server/.env` | **Pending API key** (returns honest `503 AI_NOT_CONFIGURED` until key is supplied) |

---

## 13. Deployment Instructions

1. **Neon PostgreSQL**: Keep existing cloud database connection string (`DATABASE_URL`).
2. **Backend (Render)**:
   - Deploy `server/` using `render.yaml` (`npm install` → `npm start`, health check `/api/health`).
   - Configure `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`.
3. **Frontend (Vercel)**:
   - Deploy `client/` (Vite preset, build `npm run build`, output `dist/`).
   - Set `VITE_API_URL` to your deployed Render backend URL.
   - `client/vercel.json` ensures SPA routes resolve cleanly on refresh.
4. **Post-Deploy**: Add the live Vercel URL to Render's `CLIENT_URL` environment variable and test live health, auth, jobs, applications, admin, and AI chat endpoints.

---

## 14. GitHub Repository Information

- **Repository Status**: Ready for initialization/push (see `README.md` for `git init` / `git push` commands).
- **`.gitignore`**: Excludes `node_modules/`, `dist/`, `build/`, `.env`, `.env.local`, `.env.*.local`, logs, and IDE/OS files.
- **Secrets Safety**: Real `.env` files are excluded and never committed. `.env.example` templates are provided for both `client/` and `server/`.
- **Live Repository URL**: *(Add your GitHub URL after pushing.)*

---

## 15. Screenshots Checklist (For Final Submission)

Capture the following screenshots before submitting your Saylani assignment:

- [ ] **Home Page (Desktop)** showing hero search bar, live API badge, and featured open jobs.
- [ ] **Home Page (Mobile)** showing responsive layout and mobile navigation menu.
- [ ] **Browse Jobs Page (`/jobs`)** with search/filters and job cards.
- [ ] **Job Details Page (`/jobs/1`)** showing salary range, description, requirements, and Apply button.
- [ ] **Register & Login Pages** demonstrating form validation and role selection.
- [ ] **Seeker Dashboard & My Applications (`/seeker/applications`)** showing application status badges and counts.
- [ ] **Employer Dashboard (`/employer/dashboard`)** showing job listings, stats, and action buttons (Applicants, Edit, Close/Reopen, Delete).
- [ ] **Employer Applicants Page** showing applicant cover letter, resume link, and status dropdown.
- [ ] **Admin Dashboard (`/admin/dashboard`)** showing Overview stats, Manage Users tab, and Manage Jobs tab.
- [ ] **AI Career Assistant Chat Widget** open with a live OpenRouter response (once `OPENROUTER_API_KEY` is added).
- [ ] **Live Deployment Proof** (Vercel frontend URL, Render `/api/health` response, and GitHub repository page).

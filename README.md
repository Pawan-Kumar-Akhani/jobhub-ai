# JobHub – AI Powered Job Portal

A full-stack, responsive, AI-powered job portal MVP built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Express.js**, **Neon PostgreSQL**, **JWT authentication**, and **OpenRouter AI (`openai/gpt-4o-mini`)**.

---

## Key Features

- **Role-Based Authentication & Authorization**
  - Register as a **Job Seeker** or **Employer** (public admin signup is blocked).
  - Secure password hashing with `bcryptjs` (10 salt rounds).
  - JWT Bearer authentication (`POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`).
  - Protected frontend routes and role-restricted backend endpoints.
- **Public Job Board & Search**
  - Live open jobs listing with keyword search, location filter, job type filter, and pagination.
  - Job detail page with full description, requirements, salary range, and posting metadata.
- **Employer Job Management**
  - Post new job listings, edit existing listings, close/reopen jobs, and delete own listings.
  - Strict ownership enforcement on both API and UI.
  - View applicants for owned jobs and update application statuses (`pending`, `reviewed`, `accepted`, `rejected`).
- **Job Seeker Application Workflow**
  - Apply to open jobs with an optional cover letter and resume/portfolio URL.
  - Automatic duplicate application prevention (API check + PostgreSQL `UNIQUE(job_id, seeker_id)`).
  - Personal **My Applications** tracker showing real-time application status counts.
- **Admin Dashboard**
  - Platform summary statistics directly from PostgreSQL (users, employers, seekers, admins, jobs, applications + status breakdown).
  - Manage Users (search, role filter, delete with self-delete and last-admin safeguards).
  - Manage Jobs (search, status filter, view applicants, close/reopen, delete).
- **AI Career Assistant (OpenRouter)**
  - Floating responsive chat widget available on every page (plus navbar & dashboard triggers).
  - Secure backend proxy (`POST /api/chat`) using `openai/gpt-4o-mini` — API key is never exposed to the browser.
  - Session conversation history, quick prompt chips, input validation, loading indicator, rate limiting, and honest error handling.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 6, Tailwind CSS v4, React Router 7, Axios |
| Backend | Node.js, Express 5, CORS, dotenv |
| Database | Neon PostgreSQL (`pg` connection pool, parameterized SQL) |
| Auth & Security | JWT (`jsonwebtoken`), `bcryptjs`, Role Middleware, Security Headers |
| AI Integration | OpenRouter API (`openai/gpt-4o-mini`) via server-side proxy |

---

## Project Structure

```text
jobhub-ai/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/             # Axios API client & domain modules (auth, jobs, applications, admin, chat)
│   │   ├── components/      # Navbar, JobCard, JobFormModal, ApplyJobModal, AIChatWidget
│   │   ├── context/         # AuthContext (JWT hydration, login, register, logout)
│   │   ├── pages/           # Home, Jobs, JobDetail, Login, Register, Dashboards, Applications
│   │   ├── routes/          # ProtectedRoute wrapper
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json          # SPA rewrite rule for Vercel
│   └── package.json
├── server/                  # Node.js + Express backend API
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, job, application, admin, chat
│   │   ├── db/              # schema.sql, seed.js, test-connection.js
│   │   ├── middleware/      # auth.js, authorize.js, errorHandler.js
│   │   ├── routes/          # auth, job, application, admin, chat
│   │   ├── utils/           # jwt.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── render.yaml              # Render blueprint for backend deployment
├── ASSIGNMENT_DOCUMENTATION.md
└── README.md
```

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js 18+ (tested with Node v24.13.0)
- A Neon PostgreSQL database URL
- An OpenRouter API key (optional for non-AI testing; required for live AI chatbot replies)

### 2. Backend Setup (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Configure `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://<user>:<password>@<host>/<db>?sslmode=require
JWT_SECRET=<at-least-32-character-random-secret>
JWT_EXPIRES_IN=7d
OPENROUTER_API_KEY=<your-openrouter-api-key>
OPENROUTER_MODEL=openai/gpt-4o-mini
```

Test database connection and initialize schema/seed (only if starting on a **fresh, empty** database):

```bash
node src/db/test-connection.js
# Optional for fresh DB only (do NOT reset existing DB):
# Run server/src/db/schema.sql in Neon SQL Editor
# node src/db/seed.js
```

Start the backend:

```bash
npm run dev
# or for production mode:
npm start
```

### 3. Frontend Setup (`client/`)

In a separate terminal:

```bash
cd client
npm install
cp .env.example .env
```

Configure `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Demo Accounts

> **Note:** These demo accounts are seeded by `server/src/db/seed.js`. Change passwords or remove demo accounts before public production use.

| Role | Email | Password |
| --- | --- | --- |
| Employer | `employer@jobhub.com` | `JobHub@123` |
| Job Seeker | `seeker@jobhub.com` | `JobHub@123` |
| Admin | `admin@jobhub.com` | `JobHub@123` |

---

## Configuring OpenRouter AI Chatbot

1. Sign in or create an account at [OpenRouter](https://openrouter.ai/).
2. Generate an API key under **Keys**.
3. Paste it into `server/.env` as `OPENROUTER_API_KEY=sk-or-v1-...`.
4. Confirm `OPENROUTER_MODEL=openai/gpt-4o-mini`.
5. Restart the backend server.

> **Security:** Never put `OPENROUTER_API_KEY` in `client/.env` or any `VITE_` variable. The frontend only talks to your Express backend endpoint `POST /api/chat`.

---

## API Endpoints Overview

### Health
- `GET /api/health` — API health check & safe `aiConfigured` flag

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register seeker or employer (`admin` blocked)
- `POST /api/auth/login` — Login and receive JWT token
- `POST /api/auth/logout` — Logout acknowledgement (client clears JWT)
- `GET /api/auth/me` — Get current authenticated user (Protected)

### Jobs (`/api/jobs`)
- `GET /api/jobs` — Public open jobs (`?search=&location=&job_type=&page=&limit=`)
- `GET /api/jobs/:id` — Job details (closed jobs visible to owner/admin only)
- `GET /api/jobs/my-jobs` — Employer's own jobs with applicant count (Employer)
- `POST /api/jobs` — Create job listing (Employer)
- `PUT /api/jobs/:id` — Update/close/reopen own job (Employer owner)
- `DELETE /api/jobs/:id` — Delete own job (Employer owner)
- `GET /api/jobs/:jobId/applications` — View applicants for a job (Owner/Admin)

### Applications (`/api/applications`)
- `POST /api/applications` — Apply for an open job (Seeker)
- `GET /api/applications/my-applications` — Seeker's own applications (Seeker)
- `PATCH /api/applications/:id/status` — Update status (Owner/Admin)

### Admin (`/api/admin` — Admin Role Only)
- `GET /api/admin/stats` — Platform user, job, and application statistics
- `GET /api/admin/users` — List/search/filter users (no `password_hash`)
- `DELETE /api/admin/users/:id` — Delete user (prevents self-delete & last-admin delete)
- `GET /api/admin/jobs` — List/search/filter all jobs (open & closed)
- `PATCH /api/admin/jobs/:id/status` — Open or close any job
- `DELETE /api/admin/jobs/:id` — Delete any job

### AI Chatbot (`/api/chat`)
- `GET /api/chat/status` — Check whether OpenRouter is configured server-side
- `POST /api/chat` — Send message + recent session history to OpenRouter proxy

---

## Deployment Guide

### Database (Neon PostgreSQL)
- Existing Neon PostgreSQL database works out of the box with SSL (`DATABASE_URL`).

### Backend (Render)
1. Push repository to GitHub (ensure `.env` is ignored).
2. Create a new **Web Service** on Render pointing to your repo (or use `render.yaml`).
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your-neon-url>`
   - `JWT_SECRET=<strong-32+-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (supports comma-separated origins)
   - `OPENROUTER_API_KEY=<your-openrouter-key>`
   - `OPENROUTER_MODEL=openai/gpt-4o-mini`

### Frontend (Vercel)
1. Import the GitHub repository into Vercel.
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
3. Deploy. `client/vercel.json` automatically handles SPA route rewrites.
4. Update `CLIENT_URL` on Render to include your final Vercel URL (no trailing slash).

---

## GitHub Preparation Commands

```bash
git init
git add .
git status   # Confirm NO .env files are staged!
git commit -m "Complete JobHub AI MVP"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## License

Built for the **Saylani Vibe Engineering with AI Agent** MVP Assignment.

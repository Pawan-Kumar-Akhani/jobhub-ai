
-- =====================================
-- JobHub Database Schema
-- PostgreSQL + Neon
-- =====================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('seeker', 'employer', 'admin')),

    company_name VARCHAR(150),
    headline VARCHAR(255),
    bio TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- 2. JOBS TABLE
CREATE TABLE IF NOT EXISTS jobs (
    id SERIAL PRIMARY KEY,

    employer_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    title VARCHAR(200) NOT NULL,
    company VARCHAR(150) NOT NULL,
    location VARCHAR(150) NOT NULL,

    job_type VARCHAR(30) NOT NULL
        CHECK (job_type IN (
            'Full-time',
            'Part-time',
            'Remote',
            'Internship',
            'Contract'
        )),

    category VARCHAR(100),

    salary_min NUMERIC(12, 2),
    salary_max NUMERIC(12, 2),

    description TEXT NOT NULL,
    requirements TEXT,

    status VARCHAR(20) DEFAULT 'open'
        CHECK (status IN ('open', 'closed')),

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        salary_min IS NULL
        OR salary_max IS NULL
        OR salary_max >= salary_min
    )
);


-- 3. APPLICATIONS TABLE
CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY,

    job_id INTEGER NOT NULL
        REFERENCES jobs(id) ON DELETE CASCADE,

    seeker_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    cover_letter TEXT,
    resume_url TEXT,

    status VARCHAR(20) DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'reviewed',
            'accepted',
            'rejected'
        )),

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(job_id, seeker_id)
);


-- =====================================
-- INDEXES
-- =====================================

CREATE INDEX IF NOT EXISTS idx_jobs_employer
ON jobs(employer_id);

CREATE INDEX IF NOT EXISTS idx_jobs_status
ON jobs(status);

CREATE INDEX IF NOT EXISTS idx_jobs_location
ON jobs(location);

CREATE INDEX IF NOT EXISTS idx_applications_seeker
ON applications(seeker_id);

CREATE INDEX IF NOT EXISTS idx_applications_job
ON applications(job_id);


-- =====================================
-- SCHEMA COMPLETE
-- =====================================



import pool from "../config/db.js";
import bcrypt from "bcryptjs";

async function seedDatabase() {
  try {
    console.log("Starting database seeding...");

    const passwordHash = await bcrypt.hash("JobHub@123", 10);

    // Create demo users
    await pool.query(
      `INSERT INTO users
        (name, email, password_hash, role, company_name, headline)
       VALUES
        ('Demo Employer', 'employer@jobhub.com', $1, 'employer', 'Tech Solutions', NULL),
        ('Demo Seeker', 'seeker@jobhub.com', $1, 'seeker', NULL, 'Junior Web Developer'),
        ('Demo Admin', 'admin@jobhub.com', $1, 'admin', NULL, NULL)
       ON CONFLICT (email) DO NOTHING`,
      [passwordHash]
    );

    // Get employer and seeker IDs
    const employerResult = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      ["employer@jobhub.com"]
    );

    const seekerResult = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      ["seeker@jobhub.com"]
    );

    const employerId = employerResult.rows[0].id;
    const seekerId = seekerResult.rows[0].id;

    // Create demo job
// Create demo job
const existingJob = await pool.query(
  "SELECT id FROM jobs WHERE employer_id = $1 AND title = $2",
  [employerId, "Junior Laravel Developer"]
);

if (existingJob.rows.length === 0) {
  await pool.query(
    `INSERT INTO jobs
      (employer_id, title, company, location, job_type,
       category, salary_min, salary_max, description,
       requirements, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      employerId,
      "Junior Laravel Developer",
      "Tech Solutions",
      "Karachi",
      "Full-time",
      "Software Development",
      40000,
      60000,
      "We are looking for a junior Laravel developer.",
      "Basic PHP, Laravel, MySQL, HTML, CSS and JavaScript.",
      "open",
    ]
  );
}
    // Create demo application
    const jobResult = await pool.query(
      "SELECT id FROM jobs WHERE employer_id = $1 AND title = $2",
      [employerId, "Junior Laravel Developer"]
    );

    await pool.query(
      `INSERT INTO applications
        (job_id, seeker_id, cover_letter, status)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (job_id, seeker_id) DO NOTHING`,
      [
        jobResult.rows[0].id,
        seekerId,
        "I am interested in this Laravel Developer position.",
        "pending",
      ]
    );

    console.log("Seed data inserted successfully!");
    console.log("Demo users, job and application are ready.");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
  
}

seedDatabase();

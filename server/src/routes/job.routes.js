import { Router } from "express";
import {
  getJobs,
  getMyJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
} from "../controllers/job.controller.js";
import { getJobApplications } from "../controllers/application.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/authorize.js";

const router = Router();

// Public job listing with search, filters, and pagination
router.get("/", getJobs);

// Protected employer route — MUST stay above "/:id" so Express doesn't treat "my-jobs" as an ID
router.get("/my-jobs", requireAuth, requireRole("employer"), getMyJobs);

// Protected employer (owner) or admin route to view applicants for a job
router.get(
  "/:jobId/applications",
  requireAuth,
  requireRole("employer", "admin"),
  getJobApplications
);

// Public job details (closed jobs visible only to owner/admin)
router.get("/:id", getJobById);

// Protected employer-only mutations (ownership enforced inside updateJob/deleteJob)
router.post("/", requireAuth, requireRole("employer"), createJob);
router.put("/:id", requireAuth, requireRole("employer"), updateJob);
router.delete("/:id", requireAuth, requireRole("employer"), deleteJob);

export default router;

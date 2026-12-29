import { Router } from "express";
import {
  createApplication,
  getMyApplications,
  updateApplicationStatus,
} from "../controllers/application.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/authorize.js";

const router = Router();

// Seeker-only application submission & personal history
router.post("/", requireAuth, requireRole("seeker"), createApplication);
router.get("/my-applications", requireAuth, requireRole("seeker"), getMyApplications);

// Employer (owner) or admin status review
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("employer", "admin"),
  updateApplicationStatus
);

export default router;

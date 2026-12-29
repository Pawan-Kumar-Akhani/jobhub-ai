import { Router } from "express";
import {
  getAdminStats,
  getAdminUsers,
  deleteAdminUser,
  getAdminJobs,
  updateAdminJobStatus,
  deleteAdminJob,
} from "../controllers/admin.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/authorize.js";

const router = Router();

// Strictly protect every admin endpoint
router.use(requireAuth, requireRole("admin"));

router.get("/stats", getAdminStats);
router.get("/users", getAdminUsers);
router.delete("/users/:id", deleteAdminUser);
router.get("/jobs", getAdminJobs);
router.patch("/jobs/:id/status", updateAdminJobStatus);
router.delete("/jobs/:id", deleteAdminJob);

export default router;

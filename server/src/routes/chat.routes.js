import { Router } from "express";
import { getChatStatus, sendChatMessage } from "../controllers/chat.controller.js";

const router = Router();

// Safe configuration status check (never exposes secrets)
router.get("/status", getChatStatus);

// Secure backend proxy to OpenRouter API
router.post("/", sendChatMessage);

export default router;

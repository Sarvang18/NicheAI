import { Router } from "express";
import { requireAuth } from "../../middleware/authMiddleware";
import dashboardRouter from "./dashboard";
import assistantsRouter from "./assistants";
import analyticsRouter from "./analytics";
import uploadRouter from "./upload";

const router = Router();

// All creator routes require authentication
router.use(requireAuth);

// Mount sub-routers
router.use("/dashboard", dashboardRouter);
router.use("/assistants", assistantsRouter);
router.use("/analytics", analyticsRouter);
router.use("/upload", uploadRouter);

export default router;

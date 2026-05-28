import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import session from "express-session";
import passport from "passport";

// Load environment variables
dotenv.config();

import chatRouter from "./routes/chat";
import authRouter from "./routes/auth";
import assistantsRouter from "./routes/assistants";
import creatorRouter from "./routes/creator/index";
import internalRouter from "./routes/internal/index";

// Phase 3 cron jobs
import { startSitemapJob } from "./jobs/sitemapJob";
import { startStatsRollupJob } from "./jobs/statsRollupJob";

const app = express();
const PORT = process.env.PORT || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

// CORS configuration - allow localhost dynamically to prevent port mismatch issues (like port 3001)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      // Allow localhost on any port, or the configured FRONTEND_ORIGIN
      if (
        origin === FRONTEND_ORIGIN ||
        /^http:\/\/localhost(:\d+)?$/.test(origin) ||
        /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie", "X-Internal-Secret"],
    credentials: true,
  })
);

// Cookie Parser & Express JSON parser
app.use(cookieParser(process.env.COOKIE_SECRET || "default_cookie_secret"));
app.use(express.json());

// Express Session (required for Google OAuth strategy redirects)
app.use(
  session({
    secret: process.env.COOKIE_SECRET || "default_session_secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  })
);

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Mount routes
app.use("/api/auth", authRouter);
app.use("/api/assistants", assistantsRouter);
app.use("/api/creator", creatorRouter);
app.use("/api/internal", internalRouter);
app.use("/api", chatRouter);

// Alias to avoid breaking older categories endpoint
app.use("/api/categories", (req, res, next) => {
  req.url = "/categories";
  assistantsRouter(req, res, next);
});

// Health check GET /health returns { status: "ok", timestamp }
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error("Unhandled global error:", err);
  res.status(500).json({
    error: "Internal Server Error",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend server is running on port ${PORT}`);
  console.log(`CORS configured for origin: ${FRONTEND_ORIGIN}`);

  // Start Phase 3 cron jobs
  startSitemapJob();
  startStatsRollupJob();
});

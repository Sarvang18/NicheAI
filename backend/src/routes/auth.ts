import { Router } from "express";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import jwt from "jsonwebtoken";
import { query } from "../config/database";
import { requireAuth } from "../middleware/authMiddleware";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID || "temp_google_client_id",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "temp_google_client_secret",
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:4000/api/auth/google/callback",
      passReqToCallback: true,
    },
    async (req, accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        const name = profile.displayName || profile.name?.givenName || "Creator";
        const avatarUrl = profile.photos?.[0]?.value || "";
        const googleId = profile.id;

        if (!email) {
          return done(new Error("No email was returned from Google account."));
        }

        // Upsert creator in DB
        const sql = `
          INSERT INTO creators (email, name, avatar_url, google_id)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (google_id) 
          DO UPDATE SET 
            name = $2, 
            avatar_url = $3, 
            updated_at = NOW()
          RETURNING *
        `;
        const rows = await query<any>(sql, [email, name, avatarUrl, googleId]);
        const creator = rows[0];

        return done(null, creator);
      } catch (err) {
        return done(err);
      }
    }
  )
);

passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser((id: any, done) => {
  done(null, { id });
});

const router = Router();

// ── Google OAuth Initialization ──
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    prompt: "select_account",
    session: false,
  })
);

// ── Google OAuth Callback ──
router.get(
  "/google/callback",
  (req, res, next) => {
    passport.authenticate("google", { session: false }, (err, creator) => {
      const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

      if (err || !creator) {
        console.error("Google authentication callback failed:", err);
        return res.redirect(`${frontendOrigin}/auth/callback?success=false`);
      }

      try {
        const JWT_SECRET = process.env.JWT_SECRET || "default_jwt_secret_value_for_development";

        // Generate JWT
        const token = jwt.sign(
          {
            creatorId: creator.id,
            email: creator.email,
            name: creator.name,
            avatarUrl: creator.avatar_url,
          },
          JWT_SECRET,
          { expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as any }
        );

        // Set HTTP-only cookie containing the JWT token
        res.cookie("auth_token", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        return res.redirect(`${frontendOrigin}/auth/callback?success=true`);
      } catch (jwtErr) {
        console.error("JWT creation error in oauth callback:", jwtErr);
        return res.redirect(`${frontendOrigin}/auth/callback?success=false`);
      }
    })(req, res, next);
  }
);

// ── Get Profile (/api/auth/me) ──
router.get("/me", requireAuth, (req, res) => {
  if (!req.creator) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  return res.json({
    id: req.creator.creatorId,
    email: req.creator.email,
    name: req.creator.name,
    avatarUrl: (req.creator as any).avatarUrl,
  });
});

// ── Logout (/api/auth/logout) ──
router.post("/logout", (req, res) => {
  res.clearCookie("auth_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  return res.json({ success: true });
});

export default router;

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWTPayload } from "../types";

const JWT_SECRET = process.env.JWT_SECRET || "default_jwt_secret_value_for_development";

/**
 * Enforces authentication by verifying the auth_token cookie.
 * Returns a 401 if missing, expired, or invalid.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.auth_token;

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    req.creator = decoded;
    return next();
  } catch (err) {
    console.error("JWT verification failed:", err);
    return res.status(401).json({ error: "Authentication expired or invalid" });
  }
}

/**
 * Attempts to resolve authentication but passes through regardless.
 * Sets req.creator if valid, otherwise leaves it undefined.
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.auth_token;

  if (!token) {
    req.creator = undefined;
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    req.creator = decoded;
  } catch (err) {
    req.creator = undefined;
  }

  return next();
}

export default {
  requireAuth,
  optionalAuth,
};

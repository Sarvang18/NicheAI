import { Request, Response, NextFunction } from "express";
import { incr, expire } from "../config/redis";
import { hashIP } from "../services/sessionService";

/**
 * Sliding window rate limiter based on Redis.
 * Limits users to 10 requests per minute per hashed IP address.
 */
export async function rateLimiter(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Retrieve client IP
    const rawIp = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
    const ipString = Array.isArray(rawIp) ? rawIp[0] : String(rawIp);
    const ipHash = hashIP(ipString);

    const currentMinute = Math.floor(Date.now() / 60000);
    const key = `ratelimit:${ipHash}:${currentMinute}`;

    const count = await incr(key);
    
    // Set 60 seconds expiration for the new minute key
    if (count === 1) {
      await expire(key, 60);
    }

    if (count > 10) {
      return res.status(429).json({
        error: "Too many requests, slow down",
        retryAfter: 60,
      });
    }

    next();
  } catch (err) {
    console.error("Rate limiter Redis failure (passed safely):", err);
    next(); // Fault tolerance: permit the query if Redis is down
  }
}

export default rateLimiter;

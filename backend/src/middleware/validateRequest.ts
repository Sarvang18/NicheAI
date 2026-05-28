import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";

/**
 * Creates middleware that validates req.body against a Zod schema.
 * Returns 400 with structured errors if validation fails.
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req.body);
      req.body = parsed; // Replace with cleaned/coerced values
      return next();
    } catch (err: any) {
      if (err instanceof ZodError) {
        const issues = err.issues || [];
        const errors = issues.map((e: any) => ({
          field: (e.path || []).join("."),
          message: e.message || "Invalid value",
        }));
        return res.status(400).json({ errors });
      }
      return res.status(400).json({ errors: [{ field: "body", message: "Invalid request body" }] });
    }
  };
}

export default { validateBody };

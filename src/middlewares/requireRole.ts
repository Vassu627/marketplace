import { Response, NextFunction } from "express";
import { AuthRequest } from "./requireAuth";

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "Access denied", details: [] },
      });
    }
    next();
  };
}

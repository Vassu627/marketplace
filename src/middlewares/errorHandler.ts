import { Request, Response, NextFunction } from "express";

export function errorHandler(
    err: any,
    req: Request,
    res: Response, 
    next: NextFunction
) {
    res.status(err.status || 500).json({
        error: {
            code: err.code || "INTERNAL_ERROR",
            message: err.message || "Something went wrong",
            details: err.details || [],
        }
    })
}
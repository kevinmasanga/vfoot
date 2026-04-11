import { ApiError } from "../utils/ApiError";
import { logEvents } from "./logEvents";
import { Request, Response, NextFunction } from "express";

export const logErrors = (err: any, req: Request, res: Response, next: NextFunction) => {
    logEvents(`${err.name}: ${err.message}\t${req.method}\t${req.url}\t${req.headers.origin || "no-origin"}`, "errLog.log");
    console.error(`[Error] ${err.name}: ${err.message}`);

    const statusCode = err instanceof ApiError ? err.statusCode : 500;
    const message = err.message || "Internal Server Error";

    return res.status(statusCode).json({
        success: false,
        message,
        // Only include stack in non-production
        stack: process.env.NODE_ENV === "development" ? err.stack : undefined
    });
}
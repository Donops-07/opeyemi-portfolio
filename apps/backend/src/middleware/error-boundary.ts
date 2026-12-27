import type { Request, Response, NextFunction } from "express";

interface HttpError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
}

/**
 * Global Catch-All Error Boundary
 * Defensively catches uncaught errors, preserves 4xx client validation faults (e.g. 413 Payload Too Large),
 * and emits a sanitized fallback for 5xx application failures.
 */
export function globalErrorBoundary(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return;
  }

  const statusCode = err.status || err.statusCode || 500;

  if (statusCode >= 400 && statusCode < 500) {
    res.status(statusCode).json({
      error: err.type === "entity.too.large" ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST",
      message: err.message || "Invalid client request payload.",
    });
    return;
  }

  console.error("[GlobalErrorBoundary] Uncaught application fault:", err.stack || err.message);

  res.status(500).json({
    error: "INTERNAL_SERVER_ERROR",
    message: "A sanitized system fault occurred. Security boundaries and invariants were preserved.",
  });
}

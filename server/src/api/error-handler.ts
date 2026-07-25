import type { Request, Response, NextFunction } from 'express';
import { MapInError } from '../domain';

/**
 * Global Express error handler.
 * Maps typed errors to HTTP status codes. Never leaks internals.
 */
export function globalErrorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof MapInError) {
    res.status(err.httpStatus).json({
      error: err.message,
      code: err.code,
      details: (err as unknown as { details?: unknown }).details ?? undefined,
    });
    return;
  }

  // Unknown error — 500, no stack trace in production
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'An internal server error occurred',
    code: 'INTERNAL_ERROR',
  });
}

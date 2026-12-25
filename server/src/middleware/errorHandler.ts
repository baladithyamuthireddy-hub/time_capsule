import type { NextFunction, Request, Response } from 'express';
import { UpstreamHttpError } from '../lib/httpClient.js';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorBody>,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof UpstreamHttpError) {
    const statusCode =
      err.kind === 'rate_limited' ? 429 : err.kind === 'timeout' ? 504 : 502;
    const code =
      err.kind === 'rate_limited'
        ? 'UPSTREAM_RATE_LIMITED'
        : err.kind === 'timeout'
          ? 'UPSTREAM_TIMEOUT'
          : 'UPSTREAM_ERROR';
    res.status(statusCode).json({
      error: {
        code,
        message: err.message,
      },
    });
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    const label = err instanceof Error ? err.name : 'UnknownError';
    console.error(`Unhandled server error (${label})`);
  } else {
    console.error('Unhandled server error:', err);
  }
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}

import type { Request, Response } from 'express';
import type { ApiErrorBody } from './errorHandler.js';

export function notFoundHandler(_req: Request, res: Response<ApiErrorBody>): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API endpoint does not exist.',
    },
  });
}

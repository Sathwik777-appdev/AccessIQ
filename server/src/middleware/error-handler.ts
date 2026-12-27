import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

type HttpLikeError = Error & { status?: number; statusCode?: number; type?: string; expose?: boolean };

export function errorHandler(err: HttpLikeError, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) console.error('Error:', err.stack || err.message);
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Unique constraint violations (e.g. registering the same URL twice)
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    res.status(409).json({ error: 'A record with this value already exists' });
    return;
  }

  // Errors raised by body-parser / express (malformed JSON, payload too large, ...)
  const status = err.status || err.statusCode;
  if (status && status >= 400 && status < 500) {
    const message =
      err.type === 'entity.parse.failed'
        ? 'Malformed JSON body'
        : err.type === 'entity.too.large'
          ? 'Request body too large'
          : err.expose
            ? err.message
            : 'Bad request';
    res.status(status).json({ error: message });
    return;
  }

  console.error('Error:', err.stack || err.message);
  res.status(500).json({ error: 'Internal server error' });
}

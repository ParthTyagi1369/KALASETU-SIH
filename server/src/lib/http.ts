import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { ZodError, type ZodType } from 'zod';
import { isProd } from '../env.ts';

/** An error with an intended HTTP status — anything else becomes a 500. */
export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (m: string, d?: unknown) => new ApiError(400, m, d);
export const unauthorized = (m = 'Authentication required') => new ApiError(401, m);
export const forbidden = (m = 'Not allowed') => new ApiError(403, m);
export const notFound = (m = 'Not found') => new ApiError(404, m);
export const conflict = (m: string) => new ApiError(409, m);

/**
 * Express 5 forwards rejected promises to the error handler on its own, but
 * wrapping keeps the intent explicit and stays correct if handlers are reused
 * outside a route.
 */
export const wrap =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown): RequestHandler =>
  (req, res, next) => {
    void Promise.resolve(fn(req, res, next)).catch(next);
  };

/** Parse and narrow a request body/query, turning Zod failures into 400s. */
export const parse = <T>(schema: ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw badRequest('Request validation failed', flattenZod(result.error));
  }
  return result.data;
};

const flattenZod = (err: ZodError) =>
  err.issues.map((i) => ({
    field: i.path.join('.') || '(root)',
    message: i.message,
  }));

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new ApiError(404, `No route for ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Request validation failed', details: flattenZod(err) });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.details === undefined ? {} : { details: err.details }),
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';
  if (!isProd) console.error('[error]', err);
  res.status(500).json({
    error: isProd ? 'Unexpected server error' : message,
  });
};

/**
 * Express 5 types `req.params` values as `string | string[]` because a route may
 * use a wildcard. Every route here uses named single segments, so read them
 * through this helper rather than asserting at each call site.
 */
export const param = (req: Request, name: string): string => {
  const value = req.params[name];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
};

/** Short, human-readable ids — good enough for a single-node demo backend. */
export const id = (prefix: string) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const orderId = () =>
  `ORD${Math.floor(10000 + Math.random() * 89999)}`;
